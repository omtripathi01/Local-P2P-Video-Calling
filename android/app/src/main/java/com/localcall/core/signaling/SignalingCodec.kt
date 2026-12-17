package com.localcall.core.signaling

import com.localcall.core.common.Config
import org.json.JSONException
import org.json.JSONObject

/**
 * Turns messages into JSON text and back. The only place that knows the wire format.
 *
 * Every message has the same envelope:
 * `{ "v": 1, "type": "join", "callId": null, "payload": { ... } }`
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
        }
        return JSONObject()
            .put(KEY_VERSION, Config.PROTOCOL_VERSION)
            .put(KEY_TYPE, type)
            .put(KEY_CALL_ID, JSONObject.NULL)
            .put(KEY_PAYLOAD, payload)
            .toString()
    }

    /** Never throws: text from the network is untrusted. */
    fun decode(text: String): DecodeResult =
        try {
            val envelope = JSONObject(text)
            val version = envelope.getInt(KEY_VERSION)
            if (version != Config.PROTOCOL_VERSION) {
                DecodeResult.VersionMismatch(version)
            } else {
                decodeBody(envelope.getString(KEY_TYPE), envelope.optJSONObject(KEY_PAYLOAD) ?: JSONObject())
            }
        } catch (error: JSONException) {
            DecodeResult.Invalid(error.message ?: "Malformed message")
        }

    private fun decodeBody(type: String, payload: JSONObject): DecodeResult =
        when (type) {
            TYPE_JOIN -> decoded(
                SignalingMessage.Join(payload.getString(KEY_ROOM_ID), payload.getString(KEY_PEER_ID)),
            )
            TYPE_JOIN_ACK -> decoded(SignalingMessage.JoinAck(payload.optBoolean(KEY_RESUMED, false)))
            TYPE_JOIN_REJECT -> decodeJoinReject(payload.getString(KEY_REASON))
            TYPE_LEAVE -> decoded(SignalingMessage.Leave)
            else -> DecodeResult.Invalid("Unknown message type: $type")
        }

    private fun decodeJoinReject(reasonText: String): DecodeResult {
        val reason = JoinRejectReason.entries.firstOrNull { it.name == reasonText }
            ?: return DecodeResult.Invalid("Unknown reject reason: $reasonText")
        return decoded(SignalingMessage.JoinReject(reason))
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

        const val TYPE_JOIN = "join"
        const val TYPE_JOIN_ACK = "join_ack"
        const val TYPE_JOIN_REJECT = "join_reject"
        const val TYPE_LEAVE = "leave"
    }
}
