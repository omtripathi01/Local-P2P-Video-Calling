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

    /**
     * Messages that belong to one call. The connection layer does not read them: it
     * passes them to the call layer.
     *
     * [callId] lets the receiver drop a message from a call that is already over.
     */
    sealed interface CallMessage : SignalingMessage {
        val callId: String
    }

    /**
     * The call messages that set up the media path. The call layer hands them to the
     * media negotiation without reading them.
     */
    sealed interface NegotiationMessage : CallMessage

    /** Client to Host: rings. */
    data class CallRequest(override val callId: String) : CallMessage

    /** Host to Client: the call is answered. The Client now sends the offer. */
    data class CallAccept(override val callId: String) : CallMessage

    /** Host to Client: the call is not taken. */
    data class CallReject(override val callId: String, val reason: CallRejectReason) : CallMessage

    /** Client to Host: the Client's media description (SDP). */
    data class Offer(override val callId: String, val sdp: String) : NegotiationMessage

    /** Host to Client: the Host's media description (SDP). */
    data class Answer(override val callId: String, val sdp: String) : NegotiationMessage

    /** Either side: one network address at which the sender can receive media. */
    data class IceCandidate(
        override val callId: String,
        val sdpMid: String?,
        val sdpMLineIndex: Int,
        val candidate: String,
    ) : NegotiationMessage

    /** Either side: the sender turned its microphone or camera on or off. */
    data class MediaState(
        override val callId: String,
        val microphoneEnabled: Boolean,
        val cameraEnabled: Boolean,
    ) : CallMessage

    /** Either side: hangs up, or gives up while the call rings. */
    data class CallEnd(override val callId: String) : CallMessage

    /** Either side: an emoji that both phones show for a moment during the call. */
    data class Reaction(override val callId: String, val emoji: String) : CallMessage

    /**
     * Messages of the text chat. They belong to the room and not to a call, so they
     * carry no call ID. The connection layer does not read them: it passes them to the
     * chat layer.
     */
    sealed interface ChatSignal : SignalingMessage

    /**
     * Either side: one chat message. [id] is made by the sender and names the message on
     * both phones. [sentAt] is the sender's clock, in milliseconds since 1970.
     */
    data class ChatText(val id: String, val text: String, val sentAt: Long) : ChatSignal

    /** Either side: the chat message with this [id] arrived. */
    data class ChatAck(val id: String) : ChatSignal
}

enum class JoinRejectReason {
    ROOM_NOT_FOUND,
    ROOM_FULL,
    VERSION_MISMATCH,
}

enum class CallRejectReason {
    DECLINED,
    BUSY,
}

/** What the codec made of one received text frame. */
sealed interface DecodeResult {
    data class Decoded(val message: SignalingMessage) : DecodeResult

    /** The sender speaks another version of the protocol. */
    data class VersionMismatch(val version: Int) : DecodeResult

    /** Not valid JSON, an unknown type, a missing field, or a value outside its limits. */
    data class Invalid(val reason: String) : DecodeResult
}
