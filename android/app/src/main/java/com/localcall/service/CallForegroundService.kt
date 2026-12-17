package com.localcall.service

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.drawable.Icon
import android.os.Build
import android.os.IBinder
import com.localcall.MainActivity
import com.localcall.MainApplication
import com.localcall.R
import com.localcall.core.common.LogArea

/**
 * Keeps a call alive while the app is not on screen.
 *
 * Android stops the work of an app soon after it leaves the screen, and it closes the
 * camera and the microphone of apps in the background. A foreground service with the
 * types "camera" and "microphone" tells Android, and the user through a notification,
 * that the app is doing something the user asked for.
 *
 * The service holds no call logic. It shows the notification, and it forwards two
 * wishes to the core: "end the call" from the notification, and "the user swiped the
 * app away".
 */
class CallForegroundService : Service() {

    private val container by lazy { (application as MainApplication).container }
    private val logger by lazy { container.loggerFactory.create(LogArea.SERVICE) }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        // Android requires this soon after every start request, whatever the request asks for.
        if (!enterForeground()) {
            stopSelf()
            return START_NOT_STICKY
        }
        when (intent?.action) {
            ACTION_STOP -> leaveForeground()
            ACTION_END_CALL -> endCall()
            else -> logger.info("Call service running")
        }
        // If Android kills the process, the call is gone. Starting the service again would show a lie.
        return START_NOT_STICKY
    }

    /** The user swiped the app away: say goodbye to the other phone instead of going silent. */
    override fun onTaskRemoved(rootIntent: Intent?) {
        logger.info("App removed by the user during a call")
        container.callThread.post {
            container.callManager.endCall()
            container.connectionManager.shutdown()
        }
        super.onTaskRemoved(rootIntent)
    }

    private fun endCall() {
        container.callThread.post { container.callManager.endCall() }
    }

    private fun enterForeground(): Boolean =
        try {
            val notification = buildNotification()
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                startForeground(NOTIFICATION_ID, notification, SERVICE_TYPES)
            } else {
                startForeground(NOTIFICATION_ID, notification)
            }
            true
        } catch (error: RuntimeException) {
            // Android refuses when the app is not on screen or a permission is missing.
            // The call itself goes on for as long as the app stays on screen.
            logger.warn("The call service could not start", error)
            false
        }

    private fun leaveForeground() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
            stopForeground(STOP_FOREGROUND_REMOVE)
        }
        stopSelf()
        logger.info("Call service stopped")
    }

    private fun buildNotification(): Notification {
        val openApp = PendingIntent.getActivity(
            this,
            REQUEST_OPEN,
            Intent(this, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val endCall = PendingIntent.getService(
            this,
            REQUEST_END,
            intent(this, ACTION_END_CALL),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val endAction = Notification.Action.Builder(
            Icon.createWithResource(this, android.R.drawable.ic_menu_close_clear_cancel),
            getString(R.string.call_notification_end),
            endCall,
        ).build()
        return notificationBuilder()
            .setSmallIcon(R.drawable.ic_call_notification)
            .setContentTitle(getString(R.string.call_notification_title))
            .setContentText(getString(R.string.call_notification_text))
            .setContentIntent(openApp)
            .setOngoing(true)
            .setCategory(Notification.CATEGORY_CALL)
            .addAction(endAction)
            .build()
    }

    private fun notificationBuilder(): Notification.Builder {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            // Channels only exist from Android 8.
            @Suppress("DEPRECATION")
            return Notification.Builder(this)
        }
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        // Low importance: the notification is shown without a sound.
        val channel = NotificationChannel(
            CHANNEL_ID,
            getString(R.string.call_notification_channel),
            NotificationManager.IMPORTANCE_LOW,
        )
        manager.createNotificationChannel(channel)
        return Notification.Builder(this, CHANNEL_ID)
    }

    companion object {
        const val ACTION_STOP = "com.localcall.action.STOP_CALL_SERVICE"
        private const val ACTION_END_CALL = "com.localcall.action.END_CALL"
        private const val CHANNEL_ID = "calls"
        private const val NOTIFICATION_ID = 1
        private const val REQUEST_OPEN = 1
        private const val REQUEST_END = 2

        // The two type constants exist from Android 11. They are only read there.
        private val SERVICE_TYPES: Int
            get() = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA or ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
            } else {
                0
            }

        fun intent(context: Context, action: String? = null): Intent =
            Intent(context, CallForegroundService::class.java).setAction(action)
    }
}
