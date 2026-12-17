package com.localcall.service

import android.content.Context
import androidx.core.app.NotificationChannelCompat
import androidx.core.app.NotificationManagerCompat
import com.localcall.R

/**
 * The notification channels of the app. A channel is the unit the user can silence or
 * switch off in Android's settings, so each kind of notification has its own.
 *
 * Creating a channel that exists already changes nothing but its name, so
 * [ensureCreated] is called before every notification. Before Android 8 there are no
 * channels, and the call does nothing.
 */
class NotificationChannels(context: Context) {

    private val appContext = context.applicationContext

    fun ensureCreated() {
        val manager = NotificationManagerCompat.from(appContext)
        manager.createNotificationChannel(
            silentChannel(SESSION, NotificationManagerCompat.IMPORTANCE_LOW, R.string.notification_channel_session),
        )
        manager.createNotificationChannel(
            silentChannel(INCOMING_CALL, NotificationManagerCompat.IMPORTANCE_HIGH, R.string.notification_channel_incoming),
        )
        manager.createNotificationChannel(
            NotificationChannelCompat.Builder(MESSAGES, NotificationManagerCompat.IMPORTANCE_DEFAULT)
                .setName(appContext.getString(R.string.notification_channel_messages))
                .build(),
        )
    }

    /** A channel without sound and vibration of its own. */
    private fun silentChannel(id: String, importance: Int, nameRes: Int): NotificationChannelCompat =
        NotificationChannelCompat.Builder(id, importance)
            .setName(appContext.getString(nameRes))
            .setSound(null, null)
            .setVibrationEnabled(false)
            .build()

    companion object {
        /**
         * The open room and the running call: shown quietly for as long as they last.
         * The id is the one version 1.0 used, so a phone that had it keeps a single channel.
         */
        const val SESSION = "calls"

        /**
         * A call that rings while the app is not on screen. High importance makes Android
         * show it over other apps. It is silent, because `IncomingCallAlert` does the ringing.
         */
        const val INCOMING_CALL = "incoming_calls"

        /** A chat message from the other phone. */
        const val MESSAGES = "messages"
    }
}
