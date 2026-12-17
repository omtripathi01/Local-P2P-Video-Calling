package com.localcall.core.common

/**
 * Every port, timeout and limit used by the native side.
 *
 * Tuning the behaviour of the app means editing this file only.
 */
object Config {
    /** Version of the signaling protocol. A Client with another version is refused. */
    const val PROTOCOL_VERSION = 1

    const val DEFAULT_SIGNALING_PORT = 8765
    const val ROOM_ID_LENGTH = 6

    /** A local network answers in milliseconds, so five seconds means "not there". */
    const val SOCKET_CONNECT_TIMEOUT_MS = 5_000L
    const val JOIN_TIMEOUT_MS = 5_000L

    /** How long a call rings before it ends with "no answer". */
    const val RING_TIMEOUT_MS = 30_000L

    /** On a local network ICE connects in about a second. */
    const val ICE_CONNECT_TIMEOUT_MS = 15_000L

    /** How long the signaling link or the media path may stay broken before the call ends. */
    const val RECONNECT_WINDOW_MS = 30_000L

    /** Waiting time before each reconnection attempt. The last value repeats. */
    val RECONNECT_BACKOFF_MS: List<Long> = listOf(1_000L, 2_000L, 4_000L, 8_000L)

    /** Interval of the WebSocket ping that detects a dead link. */
    const val KEEP_ALIVE_INTERVAL_SECONDS = 5

    /** Service type the Host advertises on the local network. */
    const val NSD_SERVICE_TYPE = "_localcall._tcp."
}
