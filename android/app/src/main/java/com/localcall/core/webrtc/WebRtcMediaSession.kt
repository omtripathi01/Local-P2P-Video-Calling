package com.localcall.core.webrtc

import org.webrtc.VideoTrack

/**
 * [MediaSession] built on WebRTC: one [LocalMedia] and one [PeerLink] per call, with
 * their video published through the [VideoRouter].
 */
internal class WebRtcMediaSession(
    private val dependencies: MediaDependencies,
    private val events: MediaSessionEvents,
) : MediaSession, PeerLinkEvents, LocalMediaEvents {

    private val logger = dependencies.logger
    private val videoRouter = dependencies.videoRouter
    private var localMedia: LocalMedia? = null
    private var peerLink: PeerLink? = null
    private var released = false

    override val isFrontCamera: Boolean
        get() = localMedia?.isFrontCamera ?: true

    override fun startLocalMedia() {
        val media = LocalMedia(dependencies.context, dependencies.engine.value, logger, this)
        localMedia = media
        media.start()
        videoRouter.setTrack(VideoStream.LOCAL, media.videoTrack)
    }

    override fun openPeerConnection() {
        val link = PeerLink(dependencies.engine.value, dependencies.callThread, logger, this)
        peerLink = link
        localMedia?.let { media -> listOfNotNull(media.audioTrack, media.videoTrack).forEach(link::addTrack) }
    }

    override fun createOffer() {
        peerLink?.createOffer()
    }

    override fun acceptOffer(sdp: String) {
        peerLink?.acceptOffer(sdp)
    }

    override fun acceptAnswer(sdp: String) {
        peerLink?.acceptAnswer(sdp)
    }

    override fun addRemoteCandidate(candidate: IceCandidateInfo) {
        peerLink?.addRemoteCandidate(candidate)
    }

    override fun restartIce() {
        peerLink?.restartIce()
    }

    override fun setMicrophoneEnabled(enabled: Boolean) {
        localMedia?.setMicrophoneEnabled(enabled)
    }

    override fun setCameraEnabled(enabled: Boolean) {
        localMedia?.setCameraEnabled(enabled)
    }

    override fun switchCamera() {
        localMedia?.switchCamera()
    }

    /**
     * Reverse order of creation. The views let go of the tracks first, then the
     * connection goes, and the camera and microphone go last.
     */
    override fun release() {
        if (released) {
            return
        }
        released = true
        videoRouter.setTrack(VideoStream.REMOTE, null)
        videoRouter.setTrack(VideoStream.LOCAL, null)
        peerLink?.release()
        peerLink = null
        localMedia?.release()
        localMedia = null
        logger.info("Media released")
    }

    // Events of the connection. Already on the call thread.

    override fun onLocalDescription(kind: SdpKind, sdp: String) = events.onLocalDescription(kind, sdp)

    override fun onLocalCandidate(candidate: IceCandidateInfo) = events.onLocalCandidate(candidate)

    override fun onRemoteVideoTrack(track: VideoTrack) = videoRouter.setTrack(VideoStream.REMOTE, track)

    override fun onLinkConnected() = events.onMediaConnected()

    override fun onLinkDisconnected() = events.onMediaDisconnected()

    override fun onLinkLost() = events.onMediaPathLost()

    override fun onLinkFailed(reason: String) = events.onMediaFailed(reason)

    // Events of the camera. They arrive on the camera thread.

    override fun onCameraUnavailable(reason: String) = onCallThread { events.onCameraUnavailable(reason) }

    override fun onCameraSwitched(frontCamera: Boolean) =
        onCallThread {
            localMedia?.isFrontCamera = frontCamera
            events.onCameraSwitched(frontCamera)
        }

    private fun onCallThread(task: () -> Unit) {
        dependencies.callThread.post {
            if (!released) {
                task()
            }
        }
    }
}
