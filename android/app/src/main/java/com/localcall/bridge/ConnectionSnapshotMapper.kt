package com.localcall.bridge

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.localcall.core.connection.ConnectionSnapshot

/**
 * Converts core state into the shape declared in the TypeScript spec
 * (`ConnectionSnapshotWire`). The keys here and the fields there must stay the same.
 */
internal fun ConnectionSnapshot.toWritableMap(): WritableMap =
    Arguments.createMap().apply {
        putDouble("revision", revision.toDouble())
        putString("role", role.name)
        putString("status", status.name)
        putString("roomId", roomId)
        putString("hostAddress", hostAddress)
        port?.let { putDouble("port", it.toDouble()) } ?: putNull("port")
        putBoolean("peerConnected", peerConnected)
        putString("errorCode", error?.wire)
    }
