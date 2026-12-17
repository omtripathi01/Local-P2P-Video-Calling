package com.localcall.core.connection

import com.localcall.core.connection.ConnectionStatus.CONNECTED
import com.localcall.core.connection.ConnectionStatus.CONNECTING
import com.localcall.core.connection.ConnectionStatus.FAILED
import com.localcall.core.connection.ConnectionStatus.IDLE
import com.localcall.core.connection.ConnectionStatus.LISTENING
import com.localcall.core.connection.ConnectionStatus.RECONNECTING
import com.localcall.core.connection.ConnectionStatus.STARTING

/**
 * The connection state machine as data: for each status, the statuses that may follow.
 *
 * A change that is not in this table is a bug in our code or an event that arrived
 * late. It is refused and logged.
 */
object ConnectionTransitions {

    private val allowed: Map<ConnectionStatus, Set<ConnectionStatus>> = mapOf(
        IDLE to setOf(STARTING, CONNECTING),
        STARTING to setOf(LISTENING, FAILED, IDLE),
        LISTENING to setOf(CONNECTED, FAILED, IDLE),
        CONNECTING to setOf(CONNECTED, FAILED, IDLE),
        CONNECTED to setOf(LISTENING, RECONNECTING, FAILED, IDLE),
        RECONNECTING to setOf(CONNECTED, LISTENING, FAILED, IDLE),
        FAILED to setOf(STARTING, CONNECTING, IDLE),
    )

    fun isAllowed(from: ConnectionStatus, to: ConnectionStatus): Boolean =
        from == to || allowed[from].orEmpty().contains(to)
}
