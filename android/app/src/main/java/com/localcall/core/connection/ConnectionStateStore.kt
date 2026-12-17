package com.localcall.core.connection

import com.localcall.core.common.Logger

typealias ConnectionListener = (ConnectionSnapshot) -> Unit

/**
 * Holds the current [ConnectionSnapshot] and tells listeners about every change.
 *
 * Used on the call thread only.
 */
class ConnectionStateStore(private val logger: Logger) {

    var snapshot: ConnectionSnapshot = ConnectionSnapshot.INITIAL
        private set

    private val listeners = mutableSetOf<ConnectionListener>()

    fun addListener(listener: ConnectionListener) {
        listeners.add(listener)
    }

    fun removeListener(listener: ConnectionListener) {
        listeners.remove(listener)
    }

    /**
     * Replaces the state with the result of [change]. The revision is set here, so no
     * caller can forget it. Returns false when the state machine refuses the change.
     */
    fun update(change: (ConnectionSnapshot) -> ConnectionSnapshot): Boolean {
        val current = snapshot
        val next = change(current).copy(revision = current.revision + 1)
        if (!ConnectionTransitions.isAllowed(current.status, next.status)) {
            logger.warn("Refused transition ${current.status} -> ${next.status}")
            return false
        }
        snapshot = next
        logger.info(
            "${current.status} -> ${next.status} " +
                "(role=${next.role}, room=${next.roomId}, error=${next.error?.wire}, revision=${next.revision})",
        )
        // Copy: a listener may remove itself while it is being called.
        listeners.toList().forEach { it(next) }
        return true
    }
}
