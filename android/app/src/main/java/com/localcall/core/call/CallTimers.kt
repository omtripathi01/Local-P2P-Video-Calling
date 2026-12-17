package com.localcall.core.call

import com.localcall.core.common.CallThread
import com.localcall.core.common.Config
import kotlinx.coroutines.Job

/**
 * The waits of a call. Each wait has a limit, so a call can never hang in one state.
 *
 * A timer is cancelled when its state is left. A timer that is forgotten would fire
 * into a later call.
 */
internal class CallTimers(private val callThread: CallThread) {

    private var ring: Job? = null
    private var connect: Job? = null
    private var reconnect: Job? = null
    private var restart: Job? = null

    /** How long the call may ring. [extraMs] lets one side wait a little longer than the other. */
    fun startRing(extraMs: Long = 0, onTimeout: () -> Unit) {
        cancelRing()
        ring = callThread.postDelayed(Config.RING_TIMEOUT_MS + extraMs, onTimeout)
    }

    fun cancelRing() {
        ring?.cancel()
        ring = null
    }

    /** How long the media path may take to connect after the call was answered. */
    fun startConnect(onTimeout: () -> Unit) {
        cancelConnect()
        connect = callThread.postDelayed(Config.ICE_CONNECT_TIMEOUT_MS, onTimeout)
    }

    fun cancelConnect() {
        connect?.cancel()
        connect = null
    }

    /**
     * Starts when the media path of a running call stops. [onRestartDue] fires first and
     * asks for a new path. [onTimeout] fires when the call could not be brought back.
     */
    fun startReconnect(onRestartDue: () -> Unit, onTimeout: () -> Unit) {
        cancelReconnect()
        restart = callThread.postDelayed(Config.ICE_RESTART_DELAY_MS, onRestartDue)
        reconnect = callThread.postDelayed(Config.RECONNECT_WINDOW_MS, onTimeout)
    }

    fun cancelReconnect() {
        restart?.cancel()
        restart = null
        reconnect?.cancel()
        reconnect = null
    }

    fun cancelAll() {
        cancelRing()
        cancelConnect()
        cancelReconnect()
    }
}
