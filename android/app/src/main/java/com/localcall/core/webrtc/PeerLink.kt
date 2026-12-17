package com.localcall.core.webrtc

import com.localcall.core.common.AppError
import com.localcall.core.common.CallThread
import com.localcall.core.common.ErrorCode
import com.localcall.core.common.Logger
import com.localcall.core.common.Releasable
import com.localcall.core.common.safely
import org.webrtc.DataChannel
import org.webrtc.IceCandidate
import org.webrtc.MediaConstraints
import org.webrtc.MediaStream
import org.webrtc.MediaStreamTrack
import org.webrtc.PeerConnection
import org.webrtc.RtpTransceiver
import org.webrtc.SessionDescription
import org.webrtc.VideoTrack

/** What a [PeerLink] reports. Always called on the call thread. */
internal interface PeerLinkEvents {
    fun onLocalDescription(kind: SdpKind, sdp: String)

    fun onLocalCandidate(candidate: IceCandidateInfo)

    fun onRemoteVideoTrack(track: VideoTrack)

    fun onLinkConnected()

    fun onLinkDisconnected()

    /** The media path failed. A new negotiation can bring it back. */
    fun onLinkLost()

    /** A step of the negotiation failed. The call cannot go on. */
    fun onLinkFailed(reason: String)
}

/**
 * The WebRTC connection of one call.
 *
 * WebRTC calls back on its own threads. Every callback here only hands its work to the
 * call thread, and the work is dropped when the link was released in the meantime.
 */
internal class PeerLink(
    engine: WebRtcEngine,
    private val callThread: CallThread,
    private val logger: Logger,
    private val events: PeerLinkEvents,
) : Releasable {

    private var released = false
    private var remoteDescriptionSet = false

    /** Candidates that arrived before the remote description. WebRTC refuses them until then. */
    private val pendingCandidates = mutableListOf<IceCandidate>()

    private val observer = object : PeerConnection.Observer {
        override fun onIceCandidate(candidate: IceCandidate?) {
            val info = candidate?.let { IceCandidateInfo(it.sdpMid, it.sdpMLineIndex, it.sdp) } ?: return
            onCallThread { events.onLocalCandidate(info) }
        }

        override fun onConnectionChange(state: PeerConnection.PeerConnectionState?) =
            onCallThread { handleConnectionState(state) }

        override fun onTrack(transceiver: RtpTransceiver?) {
            val track = transceiver?.receiver?.track() as? VideoTrack ?: return
            onCallThread { events.onRemoteVideoTrack(track) }
        }

        // The remaining callbacks carry nothing this app needs.
        override fun onSignalingChange(state: PeerConnection.SignalingState?) = Unit

        override fun onIceConnectionChange(state: PeerConnection.IceConnectionState?) = Unit

        override fun onIceConnectionReceivingChange(receiving: Boolean) = Unit

        override fun onIceGatheringChange(state: PeerConnection.IceGatheringState?) = Unit

        override fun onIceCandidatesRemoved(candidates: Array<out IceCandidate>?) = Unit

        override fun onAddStream(stream: MediaStream?) = Unit

        override fun onRemoveStream(stream: MediaStream?) = Unit

        override fun onDataChannel(channel: DataChannel?) = Unit

        override fun onRenegotiationNeeded() = Unit
    }

    private val connection: PeerConnection = engine.factory.createPeerConnection(configuration(), observer)
        ?: throw AppError(ErrorCode.MEDIA_FAILED, "The peer connection could not be created")

    fun addTrack(track: MediaStreamTrack) {
        connection.addTrack(track, listOf(STREAM_ID))
    }

    fun createOffer() {
        connection.createOffer(created(SdpKind.OFFER), MediaConstraints())
    }

    fun acceptOffer(sdp: String) {
        val onSet = {
            drainPendingCandidates()
            connection.createAnswer(created(SdpKind.ANSWER), MediaConstraints())
        }
        connection.setRemoteDescription(applied("remote offer", onSet), SessionDescription(SessionDescription.Type.OFFER, sdp))
    }

    fun acceptAnswer(sdp: String) {
        // An answer to an offer that was sent twice arrives twice. Only the first one is expected.
        if (connection.signalingState() != PeerConnection.SignalingState.HAVE_LOCAL_OFFER) {
            logger.info("Ignored an answer that is not expected")
            return
        }
        connection.setRemoteDescription(
            applied("remote answer") { drainPendingCandidates() },
            SessionDescription(SessionDescription.Type.ANSWER, sdp),
        )
    }

    /**
     * Asks for new network addresses on both sides and negotiates again. The camera,
     * the microphone and the call itself stay as they are.
     */
    fun restartIce() {
        if (connection.signalingState() == PeerConnection.SignalingState.HAVE_LOCAL_OFFER) {
            // The last offer got no answer, most likely because the link was down. Send it again.
            connection.localDescription?.let { events.onLocalDescription(SdpKind.OFFER, it.description) }
            return
        }
        connection.restartIce()
        createOffer()
    }

    fun addRemoteCandidate(info: IceCandidateInfo) {
        val candidate = IceCandidate(info.sdpMid, info.sdpMLineIndex, info.candidate)
        if (remoteDescriptionSet) {
            connection.addIceCandidate(candidate)
        } else {
            pendingCandidates.add(candidate)
        }
    }

    override fun release() {
        if (released) {
            return
        }
        released = true
        pendingCandidates.clear()
        safely(logger, "dispose peer connection") { connection.dispose() }
    }

    /** A description was created: apply it locally, then report it so it can be sent. */
    private fun created(kind: SdpKind): SdpCallback =
        SdpCallback(
            onCreated = { description ->
                onCallThread {
                    val onSet = { events.onLocalDescription(kind, description.description) }
                    connection.setLocalDescription(applied("local ${kind.name.lowercase()}", onSet), description)
                }
            },
            onFailure = { reason -> fail("create ${kind.name.lowercase()}", reason) },
        )

    private fun applied(step: String, onSet: () -> Unit): SdpCallback =
        SdpCallback(
            onSet = { onCallThread(onSet) },
            onFailure = { reason -> fail("set $step", reason) },
        )

    private fun drainPendingCandidates() {
        remoteDescriptionSet = true
        pendingCandidates.forEach { connection.addIceCandidate(it) }
        pendingCandidates.clear()
    }

    private fun handleConnectionState(state: PeerConnection.PeerConnectionState?) {
        logger.info("Media path: $state")
        when (state) {
            PeerConnection.PeerConnectionState.CONNECTED -> events.onLinkConnected()
            PeerConnection.PeerConnectionState.DISCONNECTED -> events.onLinkDisconnected()
            PeerConnection.PeerConnectionState.FAILED -> events.onLinkLost()
            PeerConnection.PeerConnectionState.NEW,
            PeerConnection.PeerConnectionState.CONNECTING,
            PeerConnection.PeerConnectionState.CLOSED,
            null,
            -> Unit
        }
    }

    private fun fail(step: String, reason: String) {
        onCallThread { events.onLinkFailed("Could not $step: $reason") }
    }

    private fun onCallThread(task: () -> Unit) {
        callThread.post {
            if (!released) {
                task()
            }
        }
    }

    private fun configuration(): PeerConnection.RTCConfiguration =
        // No ICE servers: both phones are on one local network, so their own addresses
        // are enough. No STUN or TURN server is contacted.
        PeerConnection.RTCConfiguration(emptyList()).apply {
            sdpSemantics = PeerConnection.SdpSemantics.UNIFIED_PLAN
            // Audio and video share one connection, so one set of addresses is collected
            // and tested instead of one set for each.
            bundlePolicy = PeerConnection.BundlePolicy.MAXBUNDLE
            // Keep looking for addresses during the call, so a network that comes back
            // is found without a new negotiation.
            continualGatheringPolicy = PeerConnection.ContinualGatheringPolicy.GATHER_CONTINUALLY
        }

    private companion object {
        const val STREAM_ID = "localcall"
    }
}
