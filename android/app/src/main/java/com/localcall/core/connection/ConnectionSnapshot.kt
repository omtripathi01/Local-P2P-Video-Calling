package com.localcall.core.connection

import com.localcall.core.common.ErrorCode
import com.localcall.core.common.Revisioned

enum class ConnectionRole { NONE, HOST, CLIENT }

enum class ConnectionStatus { IDLE, STARTING, LISTENING, CONNECTING, CONNECTED, RECONNECTING, FAILED }

/**
 * The complete connection state at one moment.
 *
 * It is immutable and always sent whole. A receiver that missed an update is correct
 * again after the next one.
 */
data class ConnectionSnapshot(
    override val revision: Long,
    val role: ConnectionRole,
    val status: ConnectionStatus,
    val roomId: String?,
    /** Host: this phone's address on the local network. Client: the Host's address. */
    val hostAddress: String?,
    val port: Int?,
    /** True while the other phone is in the room. */
    val peerConnected: Boolean,
    /** Set only while [status] is FAILED. */
    val error: ErrorCode?,
) : Revisioned<ConnectionSnapshot> {

    override fun withRevision(revision: Long): ConnectionSnapshot = copy(revision = revision)

    companion object {
        val INITIAL = ConnectionSnapshot(
            revision = 0,
            role = ConnectionRole.NONE,
            status = ConnectionStatus.IDLE,
            roomId = null,
            hostAddress = null,
            port = null,
            peerConnected = false,
            error = null,
        )
    }
}
