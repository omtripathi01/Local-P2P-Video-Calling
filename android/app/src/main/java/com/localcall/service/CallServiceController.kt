package com.localcall.service

import android.content.Context
import android.os.Build
import com.localcall.core.call.CallManager
import com.localcall.core.call.CallSnapshot
import com.localcall.core.call.CallStatus
import com.localcall.core.common.CallThread
import com.localcall.core.common.Logger
import com.localcall.core.common.safely

/**
 * Starts the call service when a call needs it and stops it when the call is over.
 *
 * It only listens to the call state. The call logic does not know that a service
 * exists, so it runs the same with or without one.
 *
 * The service runs from the moment the camera opens (the caller's phone rings out, or
 * the Host has answered) until the call ends. Both moments follow a press on a button,
 * so the app is on screen, which Android requires for starting this kind of service.
 * A call that only rings on the Host needs no service: nothing is captured yet.
 */
class CallServiceController(
    context: Context,
    callThread: CallThread,
    callManager: CallManager,
    private val logger: Logger,
) {

    private val appContext = context.applicationContext
    private var running = false

    init {
        callThread.post { callManager.addListener(::onCallChanged) }
    }

    private fun onCallChanged(call: CallSnapshot) {
        val needed = call.status in STATES_WITH_OPEN_MEDIA
        if (needed == running) {
            return
        }
        running = needed
        if (needed) {
            safely(logger, "start the call service") { start() }
        } else {
            safely(logger, "stop the call service") { stop() }
        }
    }

    private fun start() {
        val intent = CallForegroundService.intent(appContext)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            appContext.startForegroundService(intent)
        } else {
            appContext.startService(intent)
        }
    }

    /**
     * The stop request goes through the service itself. Stopping it from outside before it
     * has shown its notification makes Android kill the app.
     */
    private fun stop() {
        appContext.startService(CallForegroundService.intent(appContext, CallForegroundService.ACTION_STOP))
    }

    private companion object {
        val STATES_WITH_OPEN_MEDIA = setOf(
            CallStatus.OUTGOING,
            CallStatus.CONNECTING,
            CallStatus.ACTIVE,
            CallStatus.RECONNECTING,
        )
    }
}
