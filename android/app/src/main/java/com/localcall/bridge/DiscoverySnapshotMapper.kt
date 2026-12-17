package com.localcall.bridge

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableArray
import com.facebook.react.bridge.WritableMap
import com.localcall.core.discovery.DiscoveredHost
import com.localcall.core.discovery.DiscoverySnapshot

/**
 * Converts core state into the shape declared in the TypeScript spec
 * (`DiscoverySnapshotWire`). The keys here and the fields there must stay the same.
 */
internal fun DiscoverySnapshot.toWritableMap(): WritableMap =
    Arguments.createMap().apply {
        putDouble("revision", revision.toDouble())
        putBoolean("searching", searching)
        putArray("hosts", hosts.toWritableArray())
        putString("errorCode", error?.wire)
    }

private fun List<DiscoveredHost>.toWritableArray(): WritableArray =
    Arguments.createArray().apply {
        this@toWritableArray.forEach { host -> pushMap(host.toWritableMap()) }
    }

/** The keys are the fields of `DiscoveredHostWire`. */
private fun DiscoveredHost.toWritableMap(): WritableMap =
    Arguments.createMap().apply {
        putString("name", name)
        putString("roomId", roomId)
        putString("address", address)
        putDouble("port", port.toDouble())
    }
