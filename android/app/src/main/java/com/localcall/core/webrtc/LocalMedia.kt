package com.localcall.core.webrtc

import android.content.Context
import com.localcall.core.common.AppError
import com.localcall.core.common.Config
import com.localcall.core.common.ErrorCode
import com.localcall.core.common.Logger
import com.localcall.core.common.Releasable
import com.localcall.core.common.safely
import org.webrtc.AudioSource
import org.webrtc.AudioTrack
import org.webrtc.Camera2Enumerator
import org.webrtc.CameraVideoCapturer
import org.webrtc.MediaConstraints
import org.webrtc.SurfaceTextureHelper
import org.webrtc.VideoSource
import org.webrtc.VideoTrack

/** What [LocalMedia] reports. These arrive on the camera thread, not on the call thread. */
internal interface LocalMediaEvents {
    /** The camera could not be opened, or another app took it. */
    fun onCameraUnavailable(reason: String)

    fun onCameraSwitched(frontCamera: Boolean)
}

/**
 * This phone's camera and microphone for one call.
 *
 * The chain for video is: camera -> capturer -> video source -> video track. The track
 * is what a view draws and what the connection sends.
 */
internal class LocalMedia(
    private val context: Context,
    private val engine: WebRtcEngine,
    private val logger: Logger,
    private val events: LocalMediaEvents,
) : Releasable {

    private var capturer: CameraVideoCapturer? = null
    private var surfaceHelper: SurfaceTextureHelper? = null
    private var videoSource: VideoSource? = null
    private var audioSource: AudioSource? = null

    var videoTrack: VideoTrack? = null
        private set

    var audioTrack: AudioTrack? = null
        private set

    private var cameraOpen = false

    /** Written on the call thread only: by [start], and by the owner after a camera switch. */
    var isFrontCamera: Boolean = true

    /**
     * Opens the camera and the microphone.
     *
     * Each object is stored as soon as it exists, so [release] can give back what was
     * created even when a later step fails.
     */
    fun start() {
        val enumerator = Camera2Enumerator(context)
        val names = enumerator.deviceNames
        val name = names.firstOrNull { enumerator.isFrontFacing(it) }
            ?: names.firstOrNull()
            ?: throw AppError(ErrorCode.MEDIA_FAILED, "This phone has no camera")
        isFrontCamera = enumerator.isFrontFacing(name)

        val factory = engine.factory
        val helper = SurfaceTextureHelper.create(CAPTURE_THREAD_NAME, engine.eglContext).also { surfaceHelper = it }
        val source = factory.createVideoSource(false).also { videoSource = it }
        val camera = enumerator.createCapturer(name, cameraEvents).also { capturer = it }
        camera.initialize(helper, context, source.capturerObserver)
        camera.startCapture(Config.VIDEO_WIDTH, Config.VIDEO_HEIGHT, Config.VIDEO_FPS)
        cameraOpen = true
        videoTrack = factory.createVideoTrack(VIDEO_TRACK_ID, source)

        val microphone = factory.createAudioSource(MediaConstraints()).also { audioSource = it }
        audioTrack = factory.createAudioTrack(AUDIO_TRACK_ID, microphone)
    }

    fun setMicrophoneEnabled(enabled: Boolean) {
        audioTrack?.setEnabled(enabled)
    }

    /**
     * Off closes the camera, so the camera indicator of the phone goes out. Disabling
     * only the track would keep the camera open and send black frames.
     */
    fun setCameraEnabled(enabled: Boolean) {
        val camera = capturer ?: return
        if (enabled == cameraOpen) {
            return
        }
        cameraOpen = enabled
        videoTrack?.setEnabled(enabled)
        if (enabled) {
            camera.startCapture(Config.VIDEO_WIDTH, Config.VIDEO_HEIGHT, Config.VIDEO_FPS)
        } else {
            camera.stopCapture()
        }
    }

    fun switchCamera() {
        capturer?.switchCamera(switchHandler)
    }

    /** Reverse order of creation: users of a resource go before the resource. */
    override fun release() {
        safely(logger, "stop camera") { capturer?.stopCapture() }
        safely(logger, "dispose camera") { capturer?.dispose() }
        capturer = null
        safely(logger, "dispose video track") { videoTrack?.dispose() }
        videoTrack = null
        safely(logger, "dispose audio track") { audioTrack?.dispose() }
        audioTrack = null
        safely(logger, "dispose video source") { videoSource?.dispose() }
        videoSource = null
        safely(logger, "dispose audio source") { audioSource?.dispose() }
        audioSource = null
        safely(logger, "dispose capture thread") { surfaceHelper?.dispose() }
        surfaceHelper = null
    }

    private val switchHandler = object : CameraVideoCapturer.CameraSwitchHandler {
        override fun onCameraSwitchDone(frontCamera: Boolean) = events.onCameraSwitched(frontCamera)

        override fun onCameraSwitchError(error: String?) {
            logger.warn("Camera switch failed: $error")
        }
    }

    private val cameraEvents = object : CameraVideoCapturer.CameraEventsHandler {
        override fun onCameraError(error: String?) = events.onCameraUnavailable(error ?: "Unknown camera error")

        override fun onCameraDisconnected() = events.onCameraUnavailable("The camera was taken by another app")

        /**
         * No frame for some seconds, for example while the phone is very busy. Frames
         * come back by themselves, so this is only recorded.
         */
        override fun onCameraFreezed(error: String?) = logger.warn("The camera delivers no frames: $error")

        override fun onCameraOpening(cameraName: String?) = logger.debug("Camera opening: $cameraName")

        override fun onFirstFrameAvailable() = logger.debug("First camera frame")

        override fun onCameraClosed() = logger.debug("Camera closed")
    }

    private companion object {
        const val CAPTURE_THREAD_NAME = "LocalCall-Capture"
        const val VIDEO_TRACK_ID = "video0"
        const val AUDIO_TRACK_ID = "audio0"
    }
}
