package com.localcall.core.audio

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.Ringtone
import android.media.RingtoneManager
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.VibrationAttributes
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import com.localcall.core.common.Logger
import com.localcall.core.common.Releasable
import com.localcall.core.common.safely

/**
 * Rings and vibrates while a call comes in.
 *
 * It follows the phone's own ringer setting, as a phone call does:
 * - normal: the user's ringtone, and vibration
 * - vibrate: vibration only
 * - silent: nothing
 *
 * [start] and [stop] may be called from any thread and more than once. The work runs on
 * the main thread, because the ringtone player belongs to the thread that created it.
 */
class IncomingCallAlert(context: Context, private val logger: Logger) : Releasable {

    private val appContext = context.applicationContext
    private val audioManager = appContext.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    private val vibrator: Vibrator? = findVibrator()
    private val mainThread = Handler(Looper.getMainLooper())

    // Read and changed on the main thread only.
    private var alerting = false
    private var ringtone: Ringtone? = null

    fun start() {
        mainThread.post { startOnMainThread() }
    }

    fun stop() {
        mainThread.post { stopOnMainThread() }
    }

    override fun release() = stop()

    private fun startOnMainThread() {
        if (alerting) {
            return
        }
        alerting = true
        val mode = audioManager.ringerMode
        if (mode == AudioManager.RINGER_MODE_NORMAL) {
            safely(logger, "play the ringtone") { ring() }
        }
        if (mode != AudioManager.RINGER_MODE_SILENT) {
            safely(logger, "start the vibration") { vibrate() }
        }
        logger.info("Incoming call alert on (ringer mode $mode)")
    }

    private fun stopOnMainThread() {
        if (!alerting) {
            return
        }
        alerting = false
        safely(logger, "stop the ringtone") { ringtone?.stop() }
        ringtone = null
        safely(logger, "stop the vibration") { vibrator?.cancel() }
        logger.info("Incoming call alert off")
    }

    private fun ring() {
        val uri = RingtoneManager.getActualDefaultRingtoneUri(appContext, RingtoneManager.TYPE_RINGTONE)
            ?: RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE)
        // Null when the phone has no ringtone at all.
        val player = RingtoneManager.getRingtone(appContext, uri) ?: return
        player.audioAttributes = RINGTONE_AUDIO
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
            // Below Android 9 a ringtone cannot repeat, so it plays once.
            player.isLooping = true
        }
        player.play()
        ringtone = player
    }

    private fun vibrate() {
        val device = vibrator ?: return
        if (!device.hasVibrator()) {
            return
        }
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            vibrateWithPattern(device)
            return
        }
        val effect = VibrationEffect.createWaveform(VIBRATION_PATTERN_MS, VIBRATION_REPEAT_FROM)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            // Told that this is a ringtone, Android applies the user's setting for call vibration.
            device.vibrate(effect, VibrationAttributes.createForUsage(VibrationAttributes.USAGE_RINGTONE))
        } else {
            vibrateAsRingtone(device, effect)
        }
    }

    // Android 8 to 12 take the purpose of a vibration from audio attributes.
    @Suppress("DEPRECATION")
    private fun vibrateAsRingtone(device: Vibrator, effect: VibrationEffect) {
        device.vibrate(effect, RINGTONE_AUDIO)
    }

    // Android 7 has no vibration effects, only a pattern.
    @Suppress("DEPRECATION")
    private fun vibrateWithPattern(device: Vibrator) {
        device.vibrate(VIBRATION_PATTERN_MS, VIBRATION_REPEAT_FROM)
    }

    private fun findVibrator(): Vibrator? =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            (appContext.getSystemService(Context.VIBRATOR_MANAGER_SERVICE) as? VibratorManager)?.defaultVibrator
        } else {
            legacyVibrator()
        }

    // Before Android 12 the vibrator is a system service of its own.
    @Suppress("DEPRECATION")
    private fun legacyVibrator(): Vibrator? = appContext.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator

    private companion object {
        /** Wait, buzz, pause, in milliseconds. The pattern repeats until [stop]. */
        val VIBRATION_PATTERN_MS = longArrayOf(0, 800, 1_200)

        /** The index in the pattern from which it repeats. */
        const val VIBRATION_REPEAT_FROM = 0

        val RINGTONE_AUDIO: AudioAttributes = AudioAttributes.Builder()
            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
            .build()
    }
}
