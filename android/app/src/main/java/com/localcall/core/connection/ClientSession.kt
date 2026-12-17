package com.localcall.core.connection

import com.localcall.core.common.Config
import com.localcall.core.common.ErrorCode
import com.localcall.core.common.Releasable
import com.localcall.core.signaling.DecodeResult
import com.localcall.core.signaling.JoinRejectReason
import com.localcall.core.signaling.SignalingClient
import com.localcall.core.signaling.SignalingClientListener
import com.localcall.core.signaling.SignalingMessage
import java.net.SocketTimeoutException
import kotlinx.coroutines.Job

/** What a [ClientSession] reports. Always called on the call thread. */
interface ClientSessionEvents {
    fun onJoined()

    /** The session is over. It has already released its resources. */
    fun onFailed(code: ErrorCode)

    /** A call message from the Host. */
    fun onCallMessage(message: SignalingMessage.CallMessage)

    /** A chat message from the Host. */
    fun onChatMessage(message: SignalingMessage.ChatSignal)
}

/**
 * One attempt to reach a Host and stay in its room: open the socket, send `join`, wait
 * for the answer, then watch the link.
 */
internal class ClientSession(
    private val target: HostTarget,
    private val peerId: String,
    private val context: SessionContext,
    private val events: ClientSessionEvents,
) : SignalingClientListener, Releasable {

    private val logger = context.logger
    private val client = SignalingClient(target.ip, target.port, this, logger)
    private var joined = false
    private var finished = false
    private var joinTimer: Job? = null

    fun start() {
        client.connect()
    }

    /** Sends [message] to the Host. Returns false while this phone is not in the room. */
    fun send(message: SignalingMessage): Boolean {
        if (!joined || finished) {
            return false
        }
        client.send(context.codec.encode(message))
        return true
    }

    /** Leaves on purpose. No event is reported: the caller already knows. */
    override fun release() {
        if (finished) {
            return
        }
        if (joined) {
            client.send(context.codec.encode(SignalingMessage.Leave))
        }
        finish()
    }

    // Socket events arrive on WebSocket threads. Each one is moved to the call thread.

    override fun onOpened() = onCallThread { sendJoin() }

    override fun onMessage(text: String) = onCallThread { handleMessage(text) }

    override fun onClosed(cause: Exception?) = onCallThread { handleClosed(cause) }

    private fun onCallThread(task: () -> Unit) {
        context.callThread.post {
            if (!finished) {
                task()
            }
        }
    }

    private fun sendJoin() {
        client.send(context.codec.encode(SignalingMessage.Join(target.roomId, peerId)))
        // An open socket is not enough: a Host that never answers must not leave us waiting.
        joinTimer = context.callThread.postDelayed(Config.JOIN_TIMEOUT_MS) {
            fail(ErrorCode.CONNECT_TIMEOUT)
        }
    }

    private fun handleMessage(text: String) {
        when (val result = context.codec.decode(text)) {
            is DecodeResult.Decoded -> handleDecoded(result.message)
            is DecodeResult.VersionMismatch -> fail(ErrorCode.VERSION_MISMATCH)
            is DecodeResult.Invalid -> logger.warn("Ignored message: ${result.reason}")
        }
    }

    private fun handleDecoded(message: SignalingMessage) {
        when (message) {
            is SignalingMessage.JoinAck -> {
                cancelJoinTimer()
                joined = true
                events.onJoined()
            }
            is SignalingMessage.JoinReject -> fail(message.reason.toErrorCode())
            SignalingMessage.Leave -> fail(ErrorCode.HOST_CLOSED)
            is SignalingMessage.CallMessage -> ifJoined { events.onCallMessage(message) }
            is SignalingMessage.ChatSignal -> ifJoined { events.onChatMessage(message) }
            is SignalingMessage.Join -> logger.warn("Ignored a message that only a Client may send")
        }
    }

    /** Call and chat messages count only while this phone is in the room. */
    private fun ifJoined(deliver: () -> Unit) {
        if (joined) {
            deliver()
        } else {
            logger.warn("Ignored a message that arrived before the join was confirmed")
        }
    }

    private fun handleClosed(cause: Exception?) {
        val code = when {
            joined -> ErrorCode.CONNECTION_LOST
            cause is SocketTimeoutException -> ErrorCode.CONNECT_TIMEOUT
            else -> ErrorCode.CONNECT_FAILED
        }
        logger.info("Socket closed: $code (${cause?.message ?: "no error"})")
        fail(code)
    }

    private fun fail(code: ErrorCode) {
        if (finished) {
            return
        }
        finish()
        events.onFailed(code)
    }

    /** The single cleanup path, whatever the reason for the end. */
    private fun finish() {
        finished = true
        cancelJoinTimer()
        client.release()
    }

    private fun cancelJoinTimer() {
        joinTimer?.cancel()
        joinTimer = null
    }
}

private fun JoinRejectReason.toErrorCode(): ErrorCode =
    when (this) {
        JoinRejectReason.ROOM_NOT_FOUND -> ErrorCode.ROOM_NOT_FOUND
        JoinRejectReason.ROOM_FULL -> ErrorCode.ROOM_FULL
        JoinRejectReason.VERSION_MISMATCH -> ErrorCode.VERSION_MISMATCH
    }
