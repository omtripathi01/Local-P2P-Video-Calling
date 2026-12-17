package com.localcall.core.common

/** Areas of the native code. Each area has its own log tag. */
enum class LogArea(val label: String) {
    APP("App"),
    BRIDGE("Bridge"),
    CALL("Call"),
    CHAT("Chat"),
    CONNECTION("Connection"),
    SIGNALING("Signaling"),
    DISCOVERY("Discovery"),
    WEBRTC("WebRTC"),
    AUDIO("Audio"),
    SERVICE("Service"),
}
