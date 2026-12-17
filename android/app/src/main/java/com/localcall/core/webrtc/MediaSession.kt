package com.localcall.core.webrtc

import com.localcall.core.common.Releasable

/** The two kinds of session description (SDP) in a call. */
enum class SdpKind {
    OFFER,
    ANSWER,
}

/** One network address at which a phone can receive media, in library-neutral form. */
data class IceCandidateInfo(
    val sdpMid: String?,
    val sdpMLineIndex: Int,
    val candidate: String,
)

/** What a [MediaSession] reports. Always called on the call thread. */
interface MediaSessionEvents {
    /** This phone's description is ready to be sent to the other phone. */
    fun onLocalDescription(kind: SdpKind, sdp: String)

    /** One more address of this phone, to be sent to the other phone. */
    fun onLocalCandidate(candidate: IceCandidateInfo)

    /** Audio and video flow between the phones. */
    fun onMediaConnected()

    /** The media path stopped working. It may come back by itself. */
    fun onMediaDisconnected()

    /** The media path is gone and will not come back by itself. A new one can be negotiated. */
    fun onMediaPathLost()

    /** The call cannot go on: a step of the negotiation was refused. */
    fun onMediaFailed(reason: String)

    /** The camera stopped working. The call goes on without this phone's picture. */
    fun onCameraUnavailable(reason: String)

    fun onCameraSwitched(frontCamera: Boolean)
}

/**
 * The media of one call: camera, microphone and the connection that carries them.
 *
 * The call layer talks to this interface only. No WebRTC type crosses it, so the call
 * logic can be read, and tested, without the media library.
 *
 * Every method must be called on the call thread. [release] gives back the camera, the
 * microphone and the connection, and silences every event.
 */
interface MediaSession : Releasable {

    val isFrontCamera: Boolean

    /** Opens camera and microphone. Throws when the phone has no usable camera. */
    fun startLocalMedia()

    /** Creates the connection object and gives it the local audio and video. */
    fun openPeerConnection()

    /** Caller side. The result arrives as [MediaSessionEvents.onLocalDescription]. */
    fun createOffer()

    /** Callee side: takes the caller's offer and produces the answer. */
    fun acceptOffer(sdp: String)

    /** Caller side: takes the callee's answer. */
    fun acceptAnswer(sdp: String)

    fun addRemoteCandidate(candidate: IceCandidateInfo)

    /**
     * Caller side: negotiates a new media path for the running call (an "ICE restart").
     * The new offer arrives as [MediaSessionEvents.onLocalDescription].
     */
    fun restartIce()

    fun setMicrophoneEnabled(enabled: Boolean)

    /** Off means the camera is closed, not only hidden. */
    fun setCameraEnabled(enabled: Boolean)

    /** The result arrives as [MediaSessionEvents.onCameraSwitched]. */
    fun switchCamera()
}

/** Creates one [MediaSession] per call. */
fun interface MediaSessionFactory {
    fun create(events: MediaSessionEvents): MediaSession
}
