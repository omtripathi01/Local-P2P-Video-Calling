package com.localcall.core.call

import com.localcall.core.common.AppError
import com.localcall.core.common.ErrorCode
import com.localcall.core.connection.PeerChannel
import com.localcall.core.signaling.SignalingMessage
import com.localcall.core.webrtc.MediaSession

/**
 * This phone's microphone and camera during a call.
 *
 * Two things decide whether a device is really on:
 * - what the user chose with the buttons (kept in the call snapshot), and
 * - a temporary reason to close it that the user did not choose: the app is not on
 *   screen (camera), or another app such as a phone call holds the audio (microphone).
 *
 * The user's choice is never overwritten by a temporary reason. When the reason ends,
 * the device returns to what the user chose. The other phone is told what it can
 * really see and hear, so it shows "camera off" while this app is in the background.
 *
 * Used on the call thread only.
 */
internal class LocalMediaControls(
    private val store: CallStateStore,
    private val channel: PeerChannel,
    private val media: () -> MediaSession?,
) {

    private var appVisible = true
    private var audioInterrupted = false

    fun toggleMicrophone() {
        val session = requireMedia()
        store.update { it.copy(microphoneEnabled = !it.microphoneEnabled) }
        apply(session)
    }

    fun toggleCamera() {
        val session = requireMedia()
        store.update { it.copy(cameraEnabled = !it.cameraEnabled) }
        apply(session)
    }

    /** The result arrives through the media session's own event. */
    fun switchCamera() {
        requireMedia().switchCamera()
    }

    /**
     * The camera stopped working. It is shown as turned off, and the user can turn it
     * on again to retry.
     */
    fun onCameraUnavailable() {
        store.update { it.copy(cameraEnabled = false) }
        media()?.let(::apply)
    }

    fun onAppVisibilityChanged(visible: Boolean) {
        appVisible = visible
        media()?.let(::apply)
    }

    fun onAudioInterrupted(interrupted: Boolean) {
        audioInterrupted = interrupted
        media()?.let(::apply)
    }

    /** A call is over. A reason that belonged to it does not carry into the next call. */
    fun reset() {
        audioInterrupted = false
    }

    /** Tells the other phone what it can see and hear right now. */
    fun announce() {
        val current = store.snapshot
        val callId = current.callId ?: return
        channel.send(SignalingMessage.MediaState(callId, isMicrophoneOpen(current), isCameraOpen(current)))
    }

    private fun apply(session: MediaSession) {
        val current = store.snapshot
        session.setMicrophoneEnabled(isMicrophoneOpen(current))
        session.setCameraEnabled(isCameraOpen(current))
        announce()
    }

    private fun isMicrophoneOpen(current: CallSnapshot): Boolean = current.microphoneEnabled && !audioInterrupted

    private fun isCameraOpen(current: CallSnapshot): Boolean = current.cameraEnabled && appVisible

    private fun requireMedia(): MediaSession =
        media() ?: throw AppError(ErrorCode.INVALID_STATE, "There is no call")
}
