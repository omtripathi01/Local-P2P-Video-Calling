package com.localcall.core.call

import com.localcall.core.common.Logger
import com.localcall.core.common.SnapshotStore

typealias CallListener = (CallSnapshot) -> Unit

/**
 * The call state, guarded by the state machine: a change that [CallTransitions] does
 * not allow is refused and logged.
 *
 * Used on the call thread only.
 */
class CallStateStore(private val logger: Logger) {

    private val store = SnapshotStore(CallSnapshot.INITIAL)

    val snapshot: CallSnapshot
        get() = store.snapshot

    fun addListener(listener: CallListener) = store.addListener(listener)

    fun removeListener(listener: CallListener) = store.removeListener(listener)

    /** Replaces the state with the result of [change]. Returns false when it is refused. */
    fun update(change: (CallSnapshot) -> CallSnapshot): Boolean {
        val current = store.snapshot
        val candidate = change(current)
        if (!CallTransitions.isAllowed(current.status, candidate.status)) {
            logger.warn("Refused transition ${current.status} -> ${candidate.status}")
            return false
        }
        val next = store.publish(candidate)
        if (next.status != current.status) {
            logger.info("${current.status} -> ${next.status} (call=${next.callId}, reason=${next.endReason}, revision=${next.revision})")
        }
        return true
    }
}
