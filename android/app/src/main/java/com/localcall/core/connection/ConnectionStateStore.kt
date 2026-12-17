package com.localcall.core.connection

import com.localcall.core.common.Logger
import com.localcall.core.common.SnapshotStore

typealias ConnectionListener = (ConnectionSnapshot) -> Unit

/**
 * The connection state, guarded by the state machine: a change that
 * [ConnectionTransitions] does not allow is refused and logged.
 *
 * Used on the call thread only.
 */
class ConnectionStateStore(private val logger: Logger) {

    private val store = SnapshotStore(ConnectionSnapshot.INITIAL)

    val snapshot: ConnectionSnapshot
        get() = store.snapshot

    fun addListener(listener: ConnectionListener) = store.addListener(listener)

    fun removeListener(listener: ConnectionListener) = store.removeListener(listener)

    /** Replaces the state with the result of [change]. Returns false when it is refused. */
    fun update(change: (ConnectionSnapshot) -> ConnectionSnapshot): Boolean {
        val current = store.snapshot
        val candidate = change(current)
        if (!ConnectionTransitions.isAllowed(current.status, candidate.status)) {
            logger.warn("Refused transition ${current.status} -> ${candidate.status}")
            return false
        }
        val next = store.publish(candidate)
        logger.info(
            "${current.status} -> ${next.status} " +
                "(role=${next.role}, room=${next.roomId}, error=${next.error?.wire}, revision=${next.revision})",
        )
        return true
    }
}
