package com.localcall.core.webrtc

import org.webrtc.SdpObserver
import org.webrtc.SessionDescription

/**
 * Adapts the four-method WebRTC observer to the callbacks a step needs.
 *
 * One WebRTC interface serves "create a description" and "set a description". Each use
 * cares about one success method only.
 */
internal class SdpCallback(
    private val onCreated: (SessionDescription) -> Unit = {},
    private val onSet: () -> Unit = {},
    private val onFailure: (String) -> Unit,
) : SdpObserver {

    override fun onCreateSuccess(description: SessionDescription?) {
        if (description == null) {
            onFailure("No description was created")
        } else {
            onCreated(description)
        }
    }

    override fun onSetSuccess() = onSet()

    override fun onCreateFailure(error: String?) = onFailure(error ?: UNKNOWN)

    override fun onSetFailure(error: String?) = onFailure(error ?: UNKNOWN)

    private companion object {
        const val UNKNOWN = "Unknown error"
    }
}
