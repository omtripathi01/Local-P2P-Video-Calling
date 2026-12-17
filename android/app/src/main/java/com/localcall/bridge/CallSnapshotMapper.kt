package com.localcall.bridge

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.localcall.core.call.CallSnapshot

/**
 * Converts core state into the shape declared in the TypeScript spec
 * (`CallSnapshotWire`). The keys here and the fields there must stay the same.
 */
internal fun CallSnapshot.toWritableMap(): WritableMap =
    Arguments.createMap().apply {
        putDouble("revision", revision.toDouble())
        putString("status", status.name)
        putString("callId", callId)
        putString("endReason", endReason?.name)
        putBoolean("microphoneEnabled", microphoneEnabled)
        putBoolean("cameraEnabled", cameraEnabled)
        putBoolean("frontCamera", frontCamera)
        putBoolean("remoteMicrophoneEnabled", remoteMicrophoneEnabled)
        putBoolean("remoteCameraEnabled", remoteCameraEnabled)
    }
