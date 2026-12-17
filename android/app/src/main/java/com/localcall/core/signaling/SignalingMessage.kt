package com.localcall.core.signaling

/**
 * The messages the two phones exchange over the WebSocket.
 *
 * A sealed interface: the compiler knows every type, so a `when` over a message must
 * handle each of them.
 */
sealed interface SignalingMessage {

    /** Client to Host: asks to enter the room. [peerId] stays the same when the Client reconnects. */
    data class Join(val roomId: String, val peerId: String) : SignalingMessage

    /** Host to Client: the Client is in the room. [resumed] is true after a reconnection. */
    data class JoinAck(val resumed: Boolean) : SignalingMessage

    /** Host to Client: the Client may not enter. */
    data class JoinReject(val reason: JoinRejectReason) : SignalingMessage

    /** Either side: leaves on purpose. A lost link sends nothing. */
    data object Leave : SignalingMessage
}

enum class JoinRejectReason {
    ROOM_NOT_FOUND,
    ROOM_FULL,
    VERSION_MISMATCH,
}

/** What the codec made of one received text frame. */
sealed interface DecodeResult {
    data class Decoded(val message: SignalingMessage) : DecodeResult

    /** The sender speaks another version of the protocol. */
    data class VersionMismatch(val version: Int) : DecodeResult

    /** Not valid JSON, an unknown type, or a missing field. */
    data class Invalid(val reason: String) : DecodeResult
}
