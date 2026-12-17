package com.localcall.bridge

import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.WritableMap
import com.localcall.core.call.CallReaction

/**
 * Converts a reaction into the shape declared in the TypeScript spec (`ReactionWire`).
 * The keys here and the fields there must stay the same.
 */
internal fun CallReaction.toWritableMap(): WritableMap =
    Arguments.createMap().apply {
        putString("id", id)
        putString("emoji", emoji)
        putBoolean("mine", mine)
    }
