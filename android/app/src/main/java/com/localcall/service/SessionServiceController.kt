package com.localcall.service

import android.content.Context
import androidx.core.content.ContextCompat
import com.localcall.core.audio.IncomingCallAlert
import com.localcall.core.call.CallListener
import com.localcall.core.call.CallManager
import com.localcall.core.call.CallSnapshot
import com.localcall.core.call.CallStatus
import com.localcall.core.common.CallThread
import com.localcall.core.common.Logger
import com.localcall.core.common.Releasable
import com.localcall.core.connection.ConnectionListener
import com.localcall.core.connection.ConnectionManager
import com.localcall.core.connection.ConnectionSnapshot
import com.localcall.core.lifecycle.AppVisibilityMonitor
import com.localcall.core.lifecycle.VisibilityListener

/**
 * Decides what the session service does, from the state of the room and of the call.
 *
 * It listens to both, works out one [SessionMode], and then:
 * - starts the service when a room opens, and stops it when the room is gone
 * - sends the service a new [SessionView] whenever what the user sees must change
 * - lets the phone ring for as long as a call comes in
 *
 * The core does not know about the service or the ringtone. This class is the only
 * link, so the rules for both are in one place.
 *
 * All state is read and changed on the call thread.
 */
class SessionServiceController(
    context: Context,
    private val callThread: CallThread,
    private val connectionManager: ConnectionManager,
    private val callManager: CallManager,
    private val appVisibility: AppVisibilityMonitor,
    private val alert: IncomingCallAlert,
    private val logger: Logger,
) : Releasable {

    private val appContext = context.applicationContext

    /** What the service was last asked to show. [SessionView.NONE] while it is stopped. */
    private var shown = SessionView.NONE
    private var serviceRunning = false
    private var ringing = false

    /** When the running call became active. Zero while no call is active. */
    private var activeSince = 0L

    private val connectionListener: ConnectionListener = { refresh() }
    private val callListener: CallListener = { refresh() }

    // Android reports visibility on the main thread. The state belongs to the call thread.
    private val visibilityListener: VisibilityListener = { visible ->
        callThread.post { refresh(appReturned = visible) }
    }

    init {
        appVisibility.addListener(visibilityListener)
        callThread.post {
            connectionManager.addListener(connectionListener)
            callManager.addListener(callListener)
            refresh()
        }
    }

    override fun release() {
        appVisibility.removeListener(visibilityListener)
        callThread.post {
            connectionManager.removeListener(connectionListener)
            callManager.removeListener(callListener)
            setRinging(false)
            stopService()
        }
    }

    /**
     * Brings service and ringtone in line with the current state.
     *
     * [appReturned] is true when the app just came back on screen. Android gives camera
     * and microphone to the service only then, so a call asks for them once more.
     */
    private fun refresh(appReturned: Boolean = false) {
        val connection = connectionManager.snapshot
        val call = callManager.snapshot
        val view = viewOf(connection, call)
        setRinging(view.mode == SessionMode.INCOMING)

        val askAgain = appReturned && view.mode == SessionMode.IN_CALL
        if (view == shown && !askAgain) {
            return
        }
        shown = view
        if (view.mode == SessionMode.NONE) {
            stopService()
        } else {
            showInService(view)
        }
    }

    private fun viewOf(connection: ConnectionSnapshot, call: CallSnapshot): SessionView {
        val mode = SessionMode.of(connection, call)
        val since = activeSinceFor(call.status)
        if (mode == SessionMode.NONE) {
            return SessionView.NONE
        }
        return SessionView(
            mode = mode,
            roomId = connection.roomId,
            connectionStatus = connection.status,
            callStatus = call.status,
            callId = call.callId,
            activeSince = since,
            needsAttention = mode == SessionMode.INCOMING && !appVisibility.isVisible,
        )
    }

    /** Remembers the moment a call became active, and forgets it when the call is over. */
    private fun activeSinceFor(status: CallStatus): Long {
        when (status) {
            CallStatus.ACTIVE -> if (activeSince == 0L) activeSince = System.currentTimeMillis()
            // A call that reconnects was active before. Its time runs on.
            CallStatus.RECONNECTING -> Unit
            CallStatus.IDLE, CallStatus.OUTGOING, CallStatus.INCOMING, CallStatus.CONNECTING, CallStatus.ENDED,
            -> activeSince = 0L
        }
        return activeSince
    }

    private fun setRinging(ring: Boolean) {
        if (ring == ringing) {
            return
        }
        ringing = ring
        if (ring) alert.start() else alert.stop()
    }

    private fun showInService(view: SessionView) {
        val request = view.writeTo(SessionForegroundService.intent(appContext))
        try {
            if (serviceRunning) {
                appContext.startService(request)
            } else {
                // From Android 8 a service that will show a notification must be started this way.
                ContextCompat.startForegroundService(appContext, request)
            }
            serviceRunning = true
        } catch (error: RuntimeException) {
            // Android refuses to start a service for an app that is not on screen.
            logger.warn("The session service could not be started", error)
            serviceRunning = false
            // Nothing is shown, so the next change tries again.
            shown = SessionView.NONE
        }
    }

    /**
     * Stops the service through the service itself. A stop from outside can arrive
     * before the service showed its notification, and Android ends the app for that.
     */
    private fun stopService() {
        if (!serviceRunning) {
            return
        }
        serviceRunning = false
        try {
            appContext.startService(SessionForegroundService.intent(appContext, SessionForegroundService.ACTION_STOP))
        } catch (error: RuntimeException) {
            logger.warn("The session service could not be asked to stop", error)
        }
    }
}
