package com.localcall.core.call

import com.localcall.core.connection.PeerChannel
import com.localcall.core.signaling.SignalingMessage
import com.localcall.core.webrtc.IceCandidateInfo
import com.localcall.core.webrtc.MediaSession
import com.localcall.core.webrtc.MediaSessionEvents
import com.localcall.core.webrtc.SdpKind

/** What the media path reports to the call manager. Always called on the call thread. */
internal interface MediaPathEvents {
    fun onMediaConnected()

    fun onMediaDisconnected()

    fun onMediaPathLost()

    fun onMediaFailed(reason: String)

    fun onCameraUnavailable(reason: String)

    fun onCameraSwitched(frontCamera: Boolean)
}

/**
 * The translator between the two phones' media sessions.
 *
 * What the local media session wants to tell the other phone (its description, its
 * addresses) goes out as signaling messages. What arrives from the other phone goes
 * into the local media session. The call manager does not read these messages: it only
 * hears whether the media path is up.
 */
internal class CallNegotiation(
    private val channel: PeerChannel,
    private val events: MediaPathEvents,
    private val currentCallId: () -> String?,
) : MediaSessionEvents {

    /** A negotiation message from the other phone. */
    fun onRemote(message: SignalingMessage.NegotiationMessage, media: MediaSession) {
        when (message) {
            is SignalingMessage.Offer -> media.acceptOffer(message.sdp)
            is SignalingMessage.Answer -> media.acceptAnswer(message.sdp)
            is SignalingMessage.IceCandidate -> media.addRemoteCandidate(
                IceCandidateInfo(message.sdpMid, message.sdpMLineIndex, message.candidate),
            )
        }
    }

    override fun onLocalDescription(kind: SdpKind, sdp: String) {
        val callId = currentCallId() ?: return
        val message = when (kind) {
            SdpKind.OFFER -> SignalingMessage.Offer(callId, sdp)
            SdpKind.ANSWER -> SignalingMessage.Answer(callId, sdp)
        }
        channel.send(message)
    }

    override fun onLocalCandidate(candidate: IceCandidateInfo) {
        val callId = currentCallId() ?: return
        channel.send(
            SignalingMessage.IceCandidate(callId, candidate.sdpMid, candidate.sdpMLineIndex, candidate.candidate),
        )
    }

    override fun onMediaConnected() = events.onMediaConnected()

    override fun onMediaDisconnected() = events.onMediaDisconnected()

    override fun onMediaPathLost() = events.onMediaPathLost()

    override fun onMediaFailed(reason: String) = events.onMediaFailed(reason)

    override fun onCameraUnavailable(reason: String) = events.onCameraUnavailable(reason)

    override fun onCameraSwitched(frontCamera: Boolean) = events.onCameraSwitched(frontCamera)
}
