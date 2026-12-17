package com.localcall.service

import android.app.Notification
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationManagerCompat
import com.localcall.MainApplication
import com.localcall.core.call.CallStatus
import com.localcall.core.common.AppError
import com.localcall.core.common.LogArea

/**
 * Keeps the app's process alive for as long as a room is open, so the other phone can
 * still reach this one while the app is not on screen.
 *
 * Android stops the work of an app that left the screen, unless the app runs a
 * *foreground service*: a service with a notification the user can see. Each start
 * request carries a [SessionView], and the service shows it. The service also tells
 * Android what kind of work it does:
 * - an open room, or a ringing call: a connection to another device
 * - a call: the same, plus camera and microphone
 *
 * The buttons of the notification arrive here as requests too (decline, hang up,
 * leave the room) and are handed to the call thread.
 */
class SessionForegroundService : Service() {

    private val container by lazy { (application as MainApplication).container }
    private val logger by lazy { container.loggerFactory.create(LogArea.SERVICE) }

    /** The notification that keeps the service in the foreground. Null while there is none. */
    private var foregroundId: Int? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val view = intent?.let { SessionView.readFrom(it) }
        when {
            view != null -> show(view, startId)
            intent?.action == ACTION_STOP -> stop(startId)
            else -> runAction(intent?.action, startId)
        }
        // Not sticky: after the process was killed there is no session left to keep alive.
        return START_NOT_STICKY
    }

    /**
     * The user swiped the app away from the recent apps list. Android does not end the
     * process while this service runs, so the room would stay open, and a call would
     * keep sending picture and sound, with no screen to end it from.
     */
    override fun onTaskRemoved(rootIntent: Intent?) {
        logger.info("The app was swiped away: the session ends")
        leaveSession("end the session")
        super.onTaskRemoved(rootIntent)
    }

    private fun show(view: SessionView, startId: Int) {
        if (enterForeground(view)) {
            logger.info("Session service shows ${view.mode}")
            return
        }
        logger.error("The session service could not enter the foreground")
        if (foregroundId == null) {
            // Android does not let a service stay that never showed its notification.
            stopSelf(startId)
        }
    }

    /** Returns false when Android refused, and the service is as it was before. */
    private fun enterForeground(view: SessionView): Boolean {
        val notifications = container.sessionNotifications
        val id = notifications.idFor(view)
        val notification = notifications.build(view)
        val wanted = typesFor(view.mode)
        if (startForegroundWith(id, notification, wanted)) {
            return true
        }
        // Android gives camera and microphone only to an app that is on screen.
        val reduced = typesFor(SessionMode.ROOM)
        if (wanted == reduced || !startForegroundWith(id, notification, reduced)) {
            return false
        }
        logger.warn("Android refused camera and microphone for the service. It runs on without them.")
        return true
    }

    private fun startForegroundWith(id: Int, notification: Notification, types: Int): Boolean {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                startForeground(id, notification, types)
            } else {
                startForeground(id, notification)
            }
        } catch (error: RuntimeException) {
            // SecurityException or IllegalStateException, depending on the Android version.
            logger.warn("Android refused the foreground state with types $types", error)
            return false
        }
        val previous = foregroundId
        foregroundId = id
        if (previous != null && previous != id) {
            // The service moved to another notification. The one it left must not stay behind.
            NotificationManagerCompat.from(this).cancel(previous)
        }
        return true
    }

    /**
     * The kinds of work the service declares for [mode]. The kinds exist from Android 10
     * (connected device) and Android 11 (camera, microphone). Older versions have none.
     */
    private fun typesFor(mode: SessionMode): Int {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) {
            return NO_TYPES
        }
        val room = ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE
        if (mode != SessionMode.IN_CALL || Build.VERSION.SDK_INT < Build.VERSION_CODES.R) {
            return room
        }
        return room or ServiceInfo.FOREGROUND_SERVICE_TYPE_CAMERA or ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE
    }

    private fun stop(startId: Int) {
        stopForeground(STOP_FOREGROUND_REMOVE)
        foregroundId = null
        // False when a newer request waits already: the service lives on for that one.
        if (stopSelfResult(startId)) {
            logger.info("Session service stopped")
        }
    }

    /** A tap on a button of the notification. */
    private fun runAction(action: String?, startId: Int) {
        when (action) {
            ACTION_DECLINE_CALL -> declineCall()
            ACTION_END_CALL -> onCallThread("end the call") { container.callManager.endCall() }
            ACTION_LEAVE_ROOM -> leaveSession("leave the room")
            else -> logger.warn("Unknown request for the session service: $action")
        }
        if (foregroundId == null) {
            // Nothing is on display, so there is no reason for the service to stay.
            stopSelf(startId)
        }
    }

    private fun declineCall() {
        val callManager = container.callManager
        onCallThread("decline the call") {
            // The call may have ended between the tap and now.
            if (callManager.snapshot.status == CallStatus.INCOMING) {
                callManager.rejectCall()
            }
        }
    }

    private fun leaveSession(step: String) {
        val callManager = container.callManager
        val connectionManager = container.connectionManager
        onCallThread(step) {
            callManager.endCall()
            connectionManager.shutdown()
        }
    }

    /** Commands of the core run on the call thread. A refused command is logged, not thrown. */
    private fun onCallThread(step: String, command: () -> Unit) {
        container.callThread.post {
            try {
                command()
            } catch (error: AppError) {
                logger.warn("Could not $step", error)
            }
        }
    }

    companion object {
        /**
         * The service is stopped by a request to itself, never from outside: a stop from
         * outside can arrive before the service showed its notification, and Android
         * ends the whole app for that.
         */
        const val ACTION_STOP = "com.localcall.action.STOP_SESSION_SERVICE"
        const val ACTION_DECLINE_CALL = "com.localcall.action.DECLINE_CALL"
        const val ACTION_END_CALL = "com.localcall.action.END_CALL"
        const val ACTION_LEAVE_ROOM = "com.localcall.action.LEAVE_ROOM"

        /** Before Android 10 a foreground service declares no kind of work. */
        private const val NO_TYPES = 0

        fun intent(context: Context, action: String? = null): Intent =
            Intent(context, SessionForegroundService::class.java).setAction(action)
    }
}
