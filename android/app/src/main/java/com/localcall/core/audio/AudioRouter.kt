package com.localcall.core.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioDeviceInfo
import android.media.AudioFocusRequest
import android.media.AudioManager
import android.os.Build
import com.localcall.core.common.CallThread
import com.localcall.core.common.Logger
import com.localcall.core.common.safely

/**
 * The phone's audio for the length of a call: call mode, where the sound goes, and
 * what happens when another app needs the audio.
 *
 * - **Call mode** turns on the echo canceller path of the phone.
 * - **Route:** a headset when one is connected, the loudspeaker otherwise. In a video
 *   call the phone is held in front of the face, not at the ear.
 * - **Audio focus:** Android's way for apps to take turns. The call asks for focus.
 *   When another app takes it (a phone call comes in, an alarm rings), the listener is
 *   told that the call is interrupted, and told again when focus returns.
 *
 * Used on the call thread only. Android reports focus changes on the main thread, so
 * they are handed to the call thread first.
 */
class AudioRouter(
    context: Context,
    private val callThread: CallThread,
    private val logger: Logger,
) {

    private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private var active = false
    private var previousMode = AudioManager.MODE_NORMAL
    private var interruptionListener: ((Boolean) -> Unit)? = null
    private var focusRequest: AudioFocusRequest? = null

    private val focusListener = AudioManager.OnAudioFocusChangeListener { change ->
        callThread.post { onFocusChanged(change) }
    }

    /** [listener] receives true when another app takes the audio, false when it gives it back. */
    fun setInterruptionListener(listener: (Boolean) -> Unit) {
        interruptionListener = listener
    }

    fun activate() {
        if (active) {
            return
        }
        active = true
        previousMode = audioManager.mode
        safely(logger, "request audio focus") { requestFocus() }
        safely(logger, "enter call audio mode") { audioManager.mode = AudioManager.MODE_IN_COMMUNICATION }
        safely(logger, "route audio") { setLoudspeaker(!hasHeadset()) }
        logger.info("Call audio on")
    }

    fun deactivate() {
        if (!active) {
            return
        }
        active = false
        safely(logger, "reset audio route") { setLoudspeaker(false) }
        safely(logger, "leave call audio mode") { audioManager.mode = previousMode }
        safely(logger, "give audio focus back") { abandonFocus() }
        logger.info("Call audio off")
    }

    private fun onFocusChanged(change: Int) {
        if (!active) {
            return
        }
        when (change) {
            AudioManager.AUDIOFOCUS_LOSS,
            AudioManager.AUDIOFOCUS_LOSS_TRANSIENT,
            -> {
                logger.info("Audio taken by another app")
                interruptionListener?.invoke(true)
            }
            AudioManager.AUDIOFOCUS_GAIN -> {
                logger.info("Audio is back")
                // The other app may have changed the mode and the route. Set them again.
                safely(logger, "enter call audio mode") { audioManager.mode = AudioManager.MODE_IN_COMMUNICATION }
                safely(logger, "route audio") { setLoudspeaker(!hasHeadset()) }
                interruptionListener?.invoke(false)
            }
            // "Duck" asks to be quieter for a moment (a notification sound). A call keeps going.
            else -> Unit
        }
    }

    private fun requestFocus() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val attributes = AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_VOICE_COMMUNICATION)
                .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH)
                .build()
            val request = AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
                .setAudioAttributes(attributes)
                .setOnAudioFocusChangeListener(focusListener)
                .build()
            focusRequest = request
            audioManager.requestAudioFocus(request)
        } else {
            // The request object only exists from Android 8.
            @Suppress("DEPRECATION")
            audioManager.requestAudioFocus(focusListener, AudioManager.STREAM_VOICE_CALL, AudioManager.AUDIOFOCUS_GAIN)
        }
    }

    private fun abandonFocus() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            focusRequest?.let { audioManager.abandonAudioFocusRequest(it) }
            focusRequest = null
        } else {
            @Suppress("DEPRECATION")
            audioManager.abandonAudioFocus(focusListener)
        }
    }

    private fun hasHeadset(): Boolean =
        audioManager.getDevices(AudioManager.GET_DEVICES_OUTPUTS).any { it.type in HEADSET_TYPES }

    private fun setLoudspeaker(on: Boolean) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            val speaker = audioManager.availableCommunicationDevices
                .firstOrNull { it.type == AudioDeviceInfo.TYPE_BUILTIN_SPEAKER }
            if (on && speaker != null) {
                audioManager.setCommunicationDevice(speaker)
            } else {
                audioManager.clearCommunicationDevice()
            }
        } else {
            // The replacement API only exists from Android 12.
            @Suppress("DEPRECATION")
            audioManager.isSpeakerphoneOn = on
        }
    }

    private companion object {
        val HEADSET_TYPES = setOf(
            AudioDeviceInfo.TYPE_WIRED_HEADSET,
            AudioDeviceInfo.TYPE_WIRED_HEADPHONES,
            AudioDeviceInfo.TYPE_USB_HEADSET,
            AudioDeviceInfo.TYPE_BLUETOOTH_SCO,
            AudioDeviceInfo.TYPE_BLUETOOTH_A2DP,
        )
    }
}
