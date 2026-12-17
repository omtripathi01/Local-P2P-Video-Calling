package com.localcall.service

import com.localcall.core.call.CallSnapshot
import com.localcall.core.call.CallStatus
import com.localcall.core.connection.ConnectionSnapshot
import com.localcall.core.connection.ConnectionStatus

/**
 * What the session service is running for. The mode decides whether the service runs,
 * which notification it shows and which kind of work it declares to Android.
 */
enum class SessionMode {
    /** No room and no call. The service is stopped. */
    NONE,

    /** This phone hosts or has joined a room, and there is no call. */
    ROOM,

    /** The other phone rings this phone. */
    INCOMING,

    /** A call that has the camera and the microphone open, or is about to. */
    IN_CALL,
    ;

    companion object {
        private val ROOM_STATES = setOf(
            ConnectionStatus.LISTENING,
            ConnectionStatus.CONNECTING,
            ConnectionStatus.CONNECTED,
            ConnectionStatus.RECONNECTING,
        )

        /** A call always wins over the room: it is the more urgent thing to show. */
        fun of(connection: ConnectionSnapshot, call: CallSnapshot): SessionMode =
            when (call.status) {
                CallStatus.INCOMING -> INCOMING
                CallStatus.OUTGOING, CallStatus.CONNECTING, CallStatus.ACTIVE, CallStatus.RECONNECTING -> IN_CALL
                CallStatus.IDLE, CallStatus.ENDED -> if (connection.status in ROOM_STATES) ROOM else NONE
            }
    }
}
