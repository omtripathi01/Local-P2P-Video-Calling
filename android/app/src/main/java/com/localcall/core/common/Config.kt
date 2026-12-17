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

    /**
     * The phone that is called waits this much longer than the caller, so that the
     * caller's timer is the one that ends an unanswered call.
     */
    const val RING_TIMEOUT_GRACE_MS = 3_000L

    /** On a local network ICE connects in about a second. */
    const val ICE_CONNECT_TIMEOUT_MS = 15_000L

    /** How long the signaling link or the media path may stay broken before the call ends. */
    const val RECONNECT_WINDOW_MS = 30_000L

    /**
     * How long the media path may stay silent before the caller negotiates a new one.
     * A short gap heals by itself, so a new negotiation is not started at once.
     */
    const val ICE_RESTART_DELAY_MS = 5_000L

    /** Waiting time before each reconnection attempt. The last value repeats. */
    val RECONNECT_BACKOFF_MS: List<Long> = listOf(1_000L, 2_000L, 4_000L, 8_000L)

    /** Interval of the WebSocket ping that detects a dead link. */
    const val KEEP_ALIVE_INTERVAL_SECONDS = 5

    /**
     * What the camera is asked to capture. The camera picks its closest supported
     * format. On a local network there is bandwidth to spare for 720p.
     */
    const val VIDEO_WIDTH = 1280
    const val VIDEO_HEIGHT = 720
    const val VIDEO_FPS = 30

    /** Service type the Host advertises on the local network. */
    const val NSD_SERVICE_TYPE = "_localcall._tcp."

    /** A found service is asked for its address this many times before it is left out. */
    const val NSD_RESOLVE_ATTEMPTS = 3
    const val NSD_RESOLVE_RETRY_DELAY_MS = 500L
}
