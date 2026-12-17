package com.localcall.service

import android.app.Notification
import android.content.Context
import androidx.core.app.NotificationCompat
import androidx.core.app.Person
import com.localcall.R
import com.localcall.core.call.CallStatus
import com.localcall.core.connection.ConnectionStatus

/**
 * Builds the notification of the session service: one look per [SessionMode].
 *
 * - **Room:** a quiet line that says the room is open, with "Leave room".
 * - **Incoming call:** Android's own call look, with Decline and Answer. While the app
 *   is not on screen it is shown over other apps, and it opens the app over the lock screen.
 * - **Call in progress:** Android's call look with the call time and "Hang up".
 *
 * It only builds. Showing is the work of [SessionForegroundService].
 */
class SessionNotifications(
    context: Context,
    private val channels: NotificationChannels,
    private val intents: SessionIntents,
) {

    private val appContext = context.applicationContext

    /**
     * The call that must draw attention is on a channel of its own, and a notification
     * on display cannot move to another channel. So it has an id of its own too.
     */
    fun idFor(view: SessionView): Int =
        if (view.needsAttention) NotificationIds.INCOMING_CALL else NotificationIds.SESSION

    fun build(view: SessionView): Notification {
        channels.ensureCreated()
        return when (view.mode) {
            SessionMode.INCOMING -> incomingCall(view)
            SessionMode.IN_CALL -> callInProgress(view)
            SessionMode.ROOM, SessionMode.NONE -> room(view)
        }
    }

    private fun room(view: SessionView): Notification {
        val leave = NotificationCompat.Action.Builder(
            NO_ICON,
            appContext.getString(R.string.room_notification_leave),
            intents.leaveRoom(),
        ).build()
        return baseBuilder(NotificationChannels.SESSION)
            .setSmallIcon(R.drawable.ic_room_notification)
            .setContentTitle(roomTitle(view))
            .setContentText(appContext.getString(roomText(view.connectionStatus)))
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .setSilent(true)
            .addAction(leave)
            .build()
    }

    private fun incomingCall(view: SessionView): Notification {
        val style = NotificationCompat.CallStyle
            .forIncomingCall(peer(view), intents.declineCall(), intents.answerCall(view.callId))
            .setIsVideo(true)
        val channel = if (view.needsAttention) NotificationChannels.INCOMING_CALL else NotificationChannels.SESSION
        val builder = baseBuilder(channel)
            .setStyle(style)
            .setContentText(appContext.getString(R.string.session_call_incoming))
            .setCategory(NotificationCompat.CATEGORY_CALL)
        if (view.needsAttention) {
            // Shown over other apps. On a locked phone Android opens the app at once.
            builder.setPriority(NotificationCompat.PRIORITY_HIGH).setFullScreenIntent(intents.openApp(), true)
        } else {
            builder.setSilent(true)
        }
        return builder.build()
    }

    private fun callInProgress(view: SessionView): Notification {
        val style = NotificationCompat.CallStyle.forOngoingCall(peer(view), intents.endCall()).setIsVideo(true)
        val builder = baseBuilder(NotificationChannels.SESSION)
            .setStyle(style)
            .setContentText(appContext.getString(callText(view.callStatus)))
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setSilent(true)
        if (view.activeSince > 0L) {
            // Android counts the call time itself, from this moment on.
            builder.setWhen(view.activeSince).setShowWhen(true).setUsesChronometer(true)
        }
        return builder.build()
    }

    /** What all three looks share. */
    private fun baseBuilder(channelId: String): NotificationCompat.Builder =
        NotificationCompat.Builder(appContext, channelId)
            .setSmallIcon(R.drawable.ic_call_notification)
            .setContentIntent(intents.openApp())
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            // Without this, Android may wait ten seconds before it shows the notification of a service.
            .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)

    /** Android's call look needs a person. The other phone has no name, so the room stands in. */
    private fun peer(view: SessionView): Person {
        val name = view.roomId?.let { appContext.getString(R.string.session_peer_name, it) }
            ?: appContext.getString(R.string.session_peer_unknown)
        return Person.Builder().setName(name).setImportant(true).build()
    }

    private fun roomTitle(view: SessionView): String {
        val roomId = view.roomId ?: return appContext.getString(R.string.app_name)
        val title = when (view.connectionStatus) {
            ConnectionStatus.CONNECTED -> R.string.room_notification_connected
            ConnectionStatus.CONNECTING -> R.string.room_notification_joining
            ConnectionStatus.RECONNECTING -> R.string.room_notification_reconnecting
            ConnectionStatus.IDLE,
            ConnectionStatus.STARTING,
            ConnectionStatus.LISTENING,
            ConnectionStatus.FAILED,
            -> R.string.room_notification_open
        }
        return appContext.getString(title, roomId)
    }

    private fun roomText(status: ConnectionStatus): Int =
        when (status) {
            ConnectionStatus.LISTENING -> R.string.room_notification_waiting
            ConnectionStatus.IDLE,
            ConnectionStatus.STARTING,
            ConnectionStatus.CONNECTING,
            ConnectionStatus.CONNECTED,
            ConnectionStatus.RECONNECTING,
            ConnectionStatus.FAILED,
            -> R.string.notification_open_app
        }

    private fun callText(status: CallStatus): Int =
        when (status) {
            CallStatus.OUTGOING -> R.string.session_call_calling
            CallStatus.CONNECTING -> R.string.session_call_connecting
            CallStatus.RECONNECTING -> R.string.session_call_reconnecting
            CallStatus.IDLE, CallStatus.INCOMING, CallStatus.ACTIVE, CallStatus.ENDED -> R.string.session_call_active
        }

    private companion object {
        /** An action without an icon. Android has not drawn action icons since version 7. */
        const val NO_ICON = 0
    }
}
