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
    val RECONNECT_BACKOFF_MS: List<Long> = listOf(1_000L, 2_000L, 3_000L)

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

    /** UDP port on which a Host answers the direct search. */
    const val LAN_SEARCH_PORT = 8766

    /** Wait between two rounds of questions of the direct search. */
    const val LAN_SEARCH_INTERVAL_MS = 1_500L

    /** A Host that has not answered for this long is taken off the list. */
    const val LAN_SEARCH_FORGET_AFTER_MS = 6_000L

    /** The longest chat message, in characters. A longer one is refused on both phones. */
    const val CHAT_MAX_LENGTH = 1_000

    /** How many chat messages are kept. With more, the oldest are dropped. */
    const val CHAT_MAX_MESSAGES = 200

    /** The longest ID a chat message may carry. The app itself uses a UUID: 36 characters. */
    const val CHAT_MAX_ID_LENGTH = 64

    /**
     * The emojis that may be sent during a call: thumbs up, red heart, tears of joy,
     * open mouth, clapping hands, party popper. Anything else is refused on both
     * phones. The picker in `src/features/call` shows the same six: keep both in step.
     */
    val REACTION_EMOJIS: Set<String> = setOf(
        "\uD83D\uDC4D",
        "\u2764\uFE0F",
        "\uD83D\uDE02",
        "\uD83D\uDE2E",
        "\uD83D\uDC4F",
        "\uD83C\uDF89",
    )

    /** A second reaction sooner than this after the last one is dropped. */
    const val REACTION_MIN_INTERVAL_MS = 300L
}
