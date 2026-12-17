package com.localcall.core.audio

import android.content.Context
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.os.Build
import com.localcall.core.common.Logger
import com.localcall.core.common.safely

/**
 * Puts the phone's audio into "call" mode for the length of a call, and puts it back.
 *
 * Call mode turns on the echo canceller path of the phone. The sound goes to a headset
 * when one is connected, and to the loudspeaker otherwise: in a video call the phone is
 * held in front of the face, not at the ear.
 *
 * Used on the call thread only.
 */
class AudioRouter(context: Context, private val logger: Logger) {

    private val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private var active = false
    private var previousMode = AudioManager.MODE_NORMAL

    fun activate() {
        if (active) {
            return
        }
        active = true
        previousMode = audioManager.mode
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
        logger.info("Call audio off")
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
