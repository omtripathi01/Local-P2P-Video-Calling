package com.localcall.core.call

import com.localcall.core.call.CallStatus.ACTIVE
import com.localcall.core.call.CallStatus.CONNECTING
import com.localcall.core.call.CallStatus.ENDED
import com.localcall.core.call.CallStatus.IDLE
import com.localcall.core.call.CallStatus.INCOMING
import com.localcall.core.call.CallStatus.OUTGOING
import com.localcall.core.call.CallStatus.RECONNECTING

/**
 * The call state machine as data: for each status, the statuses that may follow.
 *
 * Every call ends through [ENDED], and [ENDED] leads only to [IDLE]. So there is one
 * way out of a call, and the cleanup sits on it.
 */
object CallTransitions {

    private val allowed: Map<CallStatus, Set<CallStatus>> = mapOf(
        IDLE to setOf(OUTGOING, INCOMING),
        OUTGOING to setOf(CONNECTING, ENDED),
        INCOMING to setOf(CONNECTING, ENDED),
        CONNECTING to setOf(ACTIVE, ENDED),
        ACTIVE to setOf(RECONNECTING, ENDED),
        RECONNECTING to setOf(ACTIVE, ENDED),
        ENDED to setOf(IDLE),
    )

    /** A change within one status (for example the microphone goes off) is always allowed. */
    fun isAllowed(from: CallStatus, to: CallStatus): Boolean =
        from == to || allowed[from].orEmpty().contains(to)
}
