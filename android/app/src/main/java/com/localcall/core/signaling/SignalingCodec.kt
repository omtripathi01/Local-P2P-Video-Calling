package com.localcall.core.signaling

import com.localcall.core.common.Config
import org.json.JSONException
import org.json.JSONObject

/**
 * Turns messages into JSON text and back. The only place that knows the wire format.
 *
 * Every message has the same envelope:
 * `{ "v": 1, "type": "offer", "callId": "...", "payload": { ... } }`
 */
class SignalingCodec {

    fun encode(message: SignalingMessage): String {
        val payload = JSONObject()
        val type = when (message) {
            is SignalingMessage.Join -> {
                payload.put(KEY_ROOM_ID, message.roomId).put(KEY_PEER_ID, message.peerId)
                TYPE_JOIN
            }
            is SignalingMessage.JoinAck -> {
                payload.put(KEY_RESUMED, message.resumed)
                TYPE_JOIN_ACK
            }
            is SignalingMessage.JoinReject -> {
                payload.put(KEY_REASON, message.reason.name)
                TYPE_JOIN_REJECT
            }
            SignalingMessage.Leave -> TYPE_LEAVE
            is SignalingMessage.CallMessage -> encodeCallPayload(message, payload)
            is SignalingMessage.ChatSignal -> encodeChatPayload(message, payload)
        }
        val callId = (message as? SignalingMessage.CallMessage)?.callId
        return JSONObject()
            .put(KEY_VERSION, Config.PROTOCOL_VERSION)
            .put(KEY_TYPE, type)
            .put(KEY_CALL_ID, callId ?: JSONObject.NULL)
            .put(KEY_PAYLOAD, payload)
            .toString()
    }

    /** Fills [payload] and returns the message type. */
    private fun encodeCallPayload(message: SignalingMessage.CallMessage, payload: JSONObject): String =
        when (message) {
            is SignalingMessage.CallRequest -> TYPE_CALL_REQUEST
            is SignalingMessage.CallAccept -> TYPE_CALL_ACCEPT
            is SignalingMessage.CallReject -> {
                payload.put(KEY_REASON, message.reason.name)
                TYPE_CALL_REJECT
            }
            is SignalingMessage.Offer -> {
                payload.put(KEY_SDP, message.sdp)
                TYPE_OFFER
            }
            is SignalingMessage.Answer -> {
                payload.put(KEY_SDP, message.sdp)
                TYPE_ANSWER
            }
            is SignalingMessage.IceCandidate -> {
                payload.put(KEY_SDP_MID, message.sdpMid ?: JSONObject.NULL)
                    .put(KEY_SDP_M_LINE_INDEX, message.sdpMLineIndex)
                    .put(KEY_CANDIDATE, message.candidate)
                TYPE_ICE_CANDIDATE
            }
            is SignalingMessage.MediaState -> {
                payload.put(KEY_MICROPHONE_ENABLED, message.microphoneEnabled)
                    .put(KEY_CAMERA_ENABLED, message.cameraEnabled)
                TYPE_MEDIA_STATE
            }
            is SignalingMessage.CallEnd -> TYPE_CALL_END
            is SignalingMessage.Reaction -> {
                payload.put(KEY_EMOJI, message.emoji)
                TYPE_REACTION
            }
        }

    /** Fills [payload] and returns the message type. */
    private fun encodeChatPayload(message: SignalingMessage.ChatSignal, payload: JSONObject): String =
        when (message) {
            is SignalingMessage.ChatText -> {
                payload.put(KEY_ID, message.id).put(KEY_TEXT, message.text).put(KEY_SENT_AT, message.sentAt)
                TYPE_CHAT_MESSAGE
            }
            is SignalingMessage.ChatAck -> {
                payload.put(KEY_ID, message.id)
                TYPE_CHAT_ACK
            }
        }

    /** Never throws: text from the network is untrusted. */
    fun decode(text: String): DecodeResult =
        try {
            val envelope = JSONObject(text)
            val version = envelope.getInt(KEY_VERSION)
            if (version != Config.PROTOCOL_VERSION) {
                DecodeResult.VersionMismatch(version)
            } else {
                decodeBody(envelope, envelope.optJSONObject(KEY_PAYLOAD) ?: JSONObject())
            }
        } catch (error: JSONException) {
            DecodeResult.Invalid(error.message ?: "Malformed message")
        }

    private fun decodeBody(envelope: JSONObject, payload: JSONObject): DecodeResult =
        when (val type = envelope.getString(KEY_TYPE)) {
            TYPE_JOIN -> decoded(
                SignalingMessage.Join(payload.getString(KEY_ROOM_ID), payload.getString(KEY_PEER_ID)),
            )
            TYPE_JOIN_ACK -> decoded(SignalingMessage.JoinAck(payload.optBoolean(KEY_RESUMED, false)))
            TYPE_JOIN_REJECT -> decodeReason<JoinRejectReason>(payload) { SignalingMessage.JoinReject(it) }
            TYPE_LEAVE -> decoded(SignalingMessage.Leave)
            TYPE_CHAT_MESSAGE -> decodeChatText(payload)
            TYPE_CHAT_ACK -> decodeChatAck(payload)
            // Every call message must name its call. A missing ID throws and is reported as invalid.
            else -> decodeCallBody(type, envelope.getString(KEY_CALL_ID), payload)
        }

    private fun decodeCallBody(type: String, callId: String, payload: JSONObject): DecodeResult =
        when (type) {
            TYPE_CALL_REQUEST -> decoded(SignalingMessage.CallRequest(callId))
            TYPE_CALL_ACCEPT -> decoded(SignalingMessage.CallAccept(callId))
            TYPE_CALL_REJECT -> decodeReason<CallRejectReason>(payload) {
                SignalingMessage.CallReject(callId, it)
            }
            TYPE_OFFER -> decoded(SignalingMessage.Offer(callId, payload.getString(KEY_SDP)))
            TYPE_ANSWER -> decoded(SignalingMessage.Answer(callId, payload.getString(KEY_SDP)))
            TYPE_ICE_CANDIDATE -> decoded(
                SignalingMessage.IceCandidate(
                    callId = callId,
                    sdpMid = if (payload.isNull(KEY_SDP_MID)) null else payload.getString(KEY_SDP_MID),
                    sdpMLineIndex = payload.getInt(KEY_SDP_M_LINE_INDEX),
                    candidate = payload.getString(KEY_CANDIDATE),
                ),
            )
            TYPE_MEDIA_STATE -> decoded(
                SignalingMessage.MediaState(
                    callId = callId,
                    microphoneEnabled = payload.getBoolean(KEY_MICROPHONE_ENABLED),
                    cameraEnabled = payload.getBoolean(KEY_CAMERA_ENABLED),
                ),
            )
            TYPE_CALL_END -> decoded(SignalingMessage.CallEnd(callId))
            TYPE_REACTION -> decodeReaction(callId, payload)
            else -> DecodeResult.Invalid("Unknown message type: $type")
        }

    /** A reaction is one of a fixed set of emojis, so the screen never shows arbitrary text. */
    private fun decodeReaction(callId: String, payload: JSONObject): DecodeResult {
        val emoji = payload.getString(KEY_EMOJI)
        if (emoji !in Config.REACTION_EMOJIS) {
            return DecodeResult.Invalid("Unknown reaction")
        }
        return decoded(SignalingMessage.Reaction(callId, emoji))
    }

    private fun decodeChatText(payload: JSONObject): DecodeResult {
        val id = payload.getString(KEY_ID)
        val text = payload.getString(KEY_TEXT)
        return when {
            !isUsableChatId(id) -> DecodeResult.Invalid("Chat message with an empty or too long ID")
            text.isBlank() -> DecodeResult.Invalid("Chat message without text")
            text.length > Config.CHAT_MAX_LENGTH -> DecodeResult.Invalid("Chat message that is too long")
            else -> decoded(SignalingMessage.ChatText(id, text, payload.getLong(KEY_SENT_AT)))
        }
    }

    private fun decodeChatAck(payload: JSONObject): DecodeResult {
        val id = payload.getString(KEY_ID)
        if (!isUsableChatId(id)) {
            return DecodeResult.Invalid("Chat confirmation with an empty or too long ID")
        }
        return decoded(SignalingMessage.ChatAck(id))
    }

    private fun isUsableChatId(id: String): Boolean = id.isNotEmpty() && id.length <= Config.CHAT_MAX_ID_LENGTH

    /** Reads the "reason" field as a value of the enum [T]. */
    private inline fun <reified T : Enum<T>> decodeReason(
        payload: JSONObject,
        build: (T) -> SignalingMessage,
    ): DecodeResult {
        val text = payload.getString(KEY_REASON)
        val reason = enumValues<T>().firstOrNull { it.name == text }
            ?: return DecodeResult.Invalid("Unknown reason: $text")
        return decoded(build(reason))
    }

    private fun decoded(message: SignalingMessage): DecodeResult = DecodeResult.Decoded(message)

    private companion object {
        const val KEY_VERSION = "v"
        const val KEY_TYPE = "type"
        const val KEY_CALL_ID = "callId"
        const val KEY_PAYLOAD = "payload"
        const val KEY_ROOM_ID = "roomId"
        const val KEY_PEER_ID = "peerId"
        const val KEY_RESUMED = "resumed"
        const val KEY_REASON = "reason"
        const val KEY_SDP = "sdp"
        const val KEY_SDP_MID = "sdpMid"
        const val KEY_SDP_M_LINE_INDEX = "sdpMLineIndex"
        const val KEY_CANDIDATE = "candidate"
        const val KEY_MICROPHONE_ENABLED = "microphoneEnabled"
        const val KEY_CAMERA_ENABLED = "cameraEnabled"
        const val KEY_EMOJI = "emoji"
        const val KEY_ID = "id"
        const val KEY_TEXT = "text"
        const val KEY_SENT_AT = "sentAt"

        const val TYPE_JOIN = "join"
        const val TYPE_JOIN_ACK = "join_ack"
        const val TYPE_JOIN_REJECT = "join_reject"
        const val TYPE_LEAVE = "leave"
        const val TYPE_CALL_REQUEST = "call_request"
        const val TYPE_CALL_ACCEPT = "call_accept"
        const val TYPE_CALL_REJECT = "call_reject"
        const val TYPE_OFFER = "offer"
        const val TYPE_ANSWER = "answer"
        const val TYPE_ICE_CANDIDATE = "ice_candidate"
        const val TYPE_MEDIA_STATE = "media_state"
        const val TYPE_CALL_END = "call_end"
        const val TYPE_REACTION = "reaction"
        const val TYPE_CHAT_MESSAGE = "chat_message"
        const val TYPE_CHAT_ACK = "chat_ack"
    }
}
