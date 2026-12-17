package com.localcall.bridge

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import com.localcall.core.chat.ChatMessage
import com.localcall.core.chat.ChatSnapshot

/**
 * Converts core state into the shape declared in the TypeScript spec
 * (`ChatSnapshotWire`). The keys here and the fields there must stay the same.
 */
internal fun ChatSnapshot.toWritableMap(): WritableMap =
    Arguments.createMap().apply {
        putDouble("revision", revision.toDouble())
        putArray("messages", messages.toWritableArray())
        putDouble("unreadCount", unreadCount.toDouble())
        putBoolean("available", available)
    }

private fun List<ChatMessage>.toWritableArray(): WritableArray =
    Arguments.createArray().apply {
        this@toWritableArray.forEach { message -> pushMap(message.toWritableMap()) }
    }

/** The keys are the fields of `ChatMessageWire`. */
private fun ChatMessage.toWritableMap(): WritableMap =
    Arguments.createMap().apply {
        putString("id", id)
        putString("text", text)
        // A JavaScript number holds a time in milliseconds exactly.
        putDouble("sentAt", sentAt.toDouble())
        putBoolean("mine", mine)
        putString("status", status.name)
    }
