package com.localcall.service

import android.content.Intent
import com.localcall.core.call.CallStatus
import com.localcall.core.connection.ConnectionStatus

/**
 * Everything the session service needs to show, worked out by [SessionServiceController]
 * on the call thread and carried to the service inside its start request.
 *
 * The service never reads the core's state itself: that state belongs to the call
 * thread. Two equal views look the same on screen, so the controller sends a new one
 * only when something visible changed.
 */
data class SessionView(
    val mode: SessionMode,
    val roomId: String?,
    val connectionStatus: ConnectionStatus,
    val callStatus: CallStatus,
    /** The call that rings or runs. "Answer" in the notification names this call. */
    val callId: String?,
    /** When the call became active, in milliseconds since 1970. Zero before that. */
    val activeSince: Long,
    /**
     * True while a call rings and the app is not on screen. The notification must then
     * draw attention. On screen, the app shows its own incoming call screen.
     */
    val needsAttention: Boolean,
) {

    fun writeTo(intent: Intent): Intent =
        intent
            .putExtra(EXTRA_MODE, mode.name)
            .putExtra(EXTRA_ROOM_ID, roomId)
            .putExtra(EXTRA_CONNECTION_STATUS, connectionStatus.name)
            .putExtra(EXTRA_CALL_STATUS, callStatus.name)
            .putExtra(EXTRA_CALL_ID, callId)
            .putExtra(EXTRA_ACTIVE_SINCE, activeSince)
            .putExtra(EXTRA_NEEDS_ATTENTION, needsAttention)

    companion object {
        private const val EXTRA_MODE = "com.localcall.extra.MODE"
        private const val EXTRA_ROOM_ID = "com.localcall.extra.ROOM_ID"
        private const val EXTRA_CONNECTION_STATUS = "com.localcall.extra.CONNECTION_STATUS"
        private const val EXTRA_CALL_STATUS = "com.localcall.extra.CALL_STATUS"
        private const val EXTRA_CALL_ID = "com.localcall.extra.VIEW_CALL_ID"
        private const val EXTRA_ACTIVE_SINCE = "com.localcall.extra.ACTIVE_SINCE"
        private const val EXTRA_NEEDS_ATTENTION = "com.localcall.extra.NEEDS_ATTENTION"

        /** Nothing to show: no room and no call. */
        val NONE = SessionView(
            mode = SessionMode.NONE,
            roomId = null,
            connectionStatus = ConnectionStatus.IDLE,
            callStatus = CallStatus.IDLE,
            callId = null,
            activeSince = 0L,
            needsAttention = false,
        )

        /** Reads back what [writeTo] wrote. Null when the request carries no complete view. */
        fun readFrom(intent: Intent): SessionView? {
            val mode = intent.getStringExtra(EXTRA_MODE) ?: return null
            val connectionStatus = intent.getStringExtra(EXTRA_CONNECTION_STATUS) ?: return null
            val callStatus = intent.getStringExtra(EXTRA_CALL_STATUS) ?: return null
            return try {
                SessionView(
                    mode = SessionMode.valueOf(mode),
                    roomId = intent.getStringExtra(EXTRA_ROOM_ID),
                    connectionStatus = ConnectionStatus.valueOf(connectionStatus),
                    callStatus = CallStatus.valueOf(callStatus),
                    callId = intent.getStringExtra(EXTRA_CALL_ID),
                    activeSince = intent.getLongExtra(EXTRA_ACTIVE_SINCE, 0L),
                    needsAttention = intent.getBooleanExtra(EXTRA_NEEDS_ATTENTION, false),
                )
            } catch (error: IllegalArgumentException) {
                // A name this version of the app does not know. There is nothing to show for it.
                null
            }
        }
    }
}
