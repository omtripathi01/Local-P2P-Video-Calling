package com.localcall.core.connection

import com.localcall.core.common.Config
import com.localcall.core.common.ErrorCode
import com.localcall.core.common.Releasable
import com.localcall.core.signaling.SignalingMessage
import java.util.UUID
import kotlinx.coroutines.Job

/** What a [ClientLink] reports. Always called on the call thread. */
interface ClientLinkEvents {
    /** This phone is in the room: for the first time, or again after the link came back. */
    fun onJoined()

    /** The link dropped. The room is being joined again in the background. */
    fun onReconnecting()

    /** The link is over for good. Its resources are already released. */
    fun onFailed(code: ErrorCode)

    fun onCallMessage(message: SignalingMessage.CallMessage)

    fun onChatMessage(message: SignalingMessage.ChatSignal)
}

/**
 * The Client's link to one Host, kept alive across drops.
 *
 * One [ClientSession] is one socket. When a session that was in the room loses its
 * socket, this class opens a new session to the same Host, with the same peer ID, so
 * the Host recognises the phone and gives its place back.
 *
 * Retries are spaced out (1, 2, 3 seconds): a network that is coming back needs a
 * moment, and hammering it helps nobody. They stop after [Config.RECONNECT_WINDOW_MS],
 * or at once when the Host gives an answer that waiting cannot change (the room is
 * gone, the Host closed it).
 */
internal class ClientLink(
    private val target: HostTarget,
    private val context: SessionContext,
    private val events: ClientLinkEvents,
) : Releasable {

    /** One ID for the life of the link, so the Host can recognise this phone when it returns. */
    private val peerId = UUID.randomUUID().toString()
    private val logger = context.logger
    private var session: ClientSession? = null
    private var reconnecting = false
    private var attempt = 0
    private var retryTimer: Job? = null
    private var windowTimer: Job? = null
    private var released = false

    private val sessionEvents = object : ClientSessionEvents {
        override fun onJoined() {
            reconnecting = false
            attempt = 0
            cancelTimers()
            events.onJoined()
        }

        override fun onFailed(code: ErrorCode) {
            session = null
            handleFailure(code)
        }

        override fun onCallMessage(message: SignalingMessage.CallMessage) = events.onCallMessage(message)

        override fun onChatMessage(message: SignalingMessage.ChatSignal) = events.onChatMessage(message)
    }

    fun start() {
        openSession()
    }

    /** Returns false while this phone is not in the room. */
    fun send(message: SignalingMessage): Boolean = session?.send(message) ?: false

    /** Leaves on purpose. No event is reported: the caller already knows. */
    override fun release() {
        if (released) {
            return
        }
        released = true
        cancelTimers()
        session?.release()
        session = null
    }

    private fun openSession() {
        // Bound again for every attempt: after Wi-Fi returned, Android has a new network object.
        context.networkBinder.bindToNetworkOf(target.ip)
        session = ClientSession(target, peerId, context, sessionEvents).also { it.start() }
    }

    private fun handleFailure(code: ErrorCode) {
        when {
            // The link dropped while this phone was in the room: come back.
            code == ErrorCode.CONNECTION_LOST -> beginReconnecting()
            // A retry did not get through yet: keep trying until the window closes.
            reconnecting && code in PASSING_FAILURES -> scheduleRetry()
            // First attempt failed, or the Host said no: waiting changes nothing.
            else -> fail(code)
        }
    }

    private fun beginReconnecting() {
        reconnecting = true
        attempt = 0
        windowTimer?.cancel()
        windowTimer = context.callThread.postDelayed(Config.RECONNECT_WINDOW_MS) { fail(ErrorCode.CONNECTION_LOST) }
        events.onReconnecting()
        scheduleRetry()
    }

    private fun scheduleRetry() {
        val delays = Config.RECONNECT_BACKOFF_MS
        val delay = delays[attempt.coerceAtMost(delays.lastIndex)]
        attempt++
        logger.info("Rejoin attempt $attempt in $delay ms")
        retryTimer?.cancel()
        retryTimer = context.callThread.postDelayed(delay) {
            if (!released) {
                openSession()
            }
        }
    }

    private fun fail(code: ErrorCode) {
        if (released) {
            return
        }
        cancelTimers()
        session?.release()
        session = null
        reconnecting = false
        events.onFailed(code)
    }

    private fun cancelTimers() {
        retryTimer?.cancel()
        retryTimer = null
        windowTimer?.cancel()
        windowTimer = null
    }

    private companion object {
        /** Failures of a single attempt that the next attempt may not have. */
        val PASSING_FAILURES = setOf(ErrorCode.CONNECT_FAILED, ErrorCode.CONNECT_TIMEOUT)
    }
}
