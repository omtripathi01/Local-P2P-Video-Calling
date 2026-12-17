package com.localcall.core.connection

import com.localcall.core.common.Config
import com.localcall.core.common.Releasable
import com.localcall.core.signaling.DecodeResult
import com.localcall.core.signaling.JoinRejectReason
import com.localcall.core.signaling.SignalingMessage
import com.localcall.core.signaling.SignalingPeer
import com.localcall.core.signaling.SignalingServer
import com.localcall.core.signaling.SignalingServerListener
import kotlinx.coroutines.Job

/** What a [HostSession] reports. Always called on the call thread. */
interface HostSessionEvents {
    fun onListening()

    fun onServerFailed(error: Exception)

    fun onClientJoined()

    /** The Client's link dropped without a goodbye. Its place is kept for a while. */
    fun onClientLost()

    /** The room is empty: the Client left on purpose, or did not come back in time. */
    fun onClientLeft()

    /** A call message from the Client that is in the room. */
    fun onCallMessage(message: SignalingMessage.CallMessage)

    /** A chat message from the Client that is in the room. */
    fun onChatMessage(message: SignalingMessage.ChatSignal)
}

/**
 * One period of hosting: the server, the room and the single Client that may be in it.
 *
 * The room rules live here: the right room ID, the right protocol version, and one
 * Client at a time.
 *
 * A Client whose link drops without a goodbye is "absent", not gone: its place is
 * kept for [Config.RECONNECT_WINDOW_MS]. When it joins again with the same peer ID,
 * it gets its place back and a running call can continue.
 */
internal class HostSession(
    private val roomId: String,
    port: Int,
    private val context: SessionContext,
    private val events: HostSessionEvents,
) : SignalingServerListener, Releasable {

    /** The Client that is in the room. */
    private class Member(val peer: SignalingPeer, val peerId: String)

    private val logger = context.logger
    private val server = SignalingServer(port, this, logger)
    private var member: Member? = null

    /** The Client whose link dropped and who may still come back. */
    private var absentPeerId: String? = null
    private var absenceTimer: Job? = null
    private var released = false

    fun start() {
        server.start()
    }

    /** Sends [message] to the Client in the room. Returns false when the room is empty. */
    fun send(message: SignalingMessage): Boolean {
        val peer = member?.peer ?: return false
        peer.send(context.codec.encode(message))
        return true
    }

    override fun release() {
        if (released) {
            return
        }
        released = true
        // Tells the Client that the room closed on purpose, so it does not try to reconnect.
        member?.peer?.send(context.codec.encode(SignalingMessage.Leave))
        member = null
        endAbsence()
        server.release()
    }

    // Server events arrive on WebSocket threads. Each one is moved to the call thread.

    override fun onServerStarted() = onCallThread { events.onListening() }

    override fun onServerFailed(error: Exception) = onCallThread { events.onServerFailed(error) }

    override fun onClientConnected(client: SignalingPeer) = onCallThread { logger.debug("Socket opened") }

    override fun onClientMessage(client: SignalingPeer, text: String) =
        onCallThread { handleMessage(client, text) }

    override fun onClientDisconnected(client: SignalingPeer) =
        onCallThread { handleGone(client, onPurpose = false) }

    private fun onCallThread(task: () -> Unit) {
        context.callThread.post {
            // An event that was already on its way when the session ended is dropped.
            if (!released) {
                task()
            }
        }
    }

    private fun handleMessage(client: SignalingPeer, text: String) {
        when (val result = context.codec.decode(text)) {
            is DecodeResult.Decoded -> handleDecoded(client, result.message)
            is DecodeResult.VersionMismatch -> reject(client, JoinRejectReason.VERSION_MISMATCH)
            is DecodeResult.Invalid -> logger.warn("Ignored message: ${result.reason}")
        }
    }

    private fun handleDecoded(client: SignalingPeer, message: SignalingMessage) {
        when (message) {
            is SignalingMessage.Join -> handleJoin(client, message)
            SignalingMessage.Leave -> {
                handleGone(client, onPurpose = true)
                client.close()
            }
            is SignalingMessage.CallMessage -> ifInRoom(client) { events.onCallMessage(message) }
            is SignalingMessage.ChatSignal -> ifInRoom(client) { events.onChatMessage(message) }
            is SignalingMessage.JoinAck,
            is SignalingMessage.JoinReject,
            -> logger.warn("Ignored a message that only the Host may send")
        }
    }

    /** Only the phone that is in the room may take part in a call or in the chat. */
    private fun ifInRoom(client: SignalingPeer, deliver: () -> Unit) {
        if (member?.peer === client) {
            deliver()
        } else {
            logger.warn("Ignored a message from a socket that is not in the room")
        }
    }

    private fun handleJoin(client: SignalingPeer, join: SignalingMessage.Join) {
        val current = member
        when {
            join.roomId != roomId -> reject(client, JoinRejectReason.ROOM_NOT_FOUND)
            current == null -> admitToEmptyRoom(client, join.peerId)
            // The same phone on a new socket: its old link broke and it came back.
            current.peerId == join.peerId -> {
                if (current.peer !== client) {
                    current.peer.close()
                }
                admit(client, join.peerId, resumed = true)
            }
            else -> reject(client, JoinRejectReason.ROOM_FULL)
        }
    }

    private fun admitToEmptyRoom(client: SignalingPeer, peerId: String) {
        val absent = absentPeerId
        endAbsence()
        when (absent) {
            null -> admit(client, peerId, resumed = false)
            peerId -> admit(client, peerId, resumed = true)
            else -> {
                // Another phone takes the place. What the absent phone had here is over.
                events.onClientLeft()
                admit(client, peerId, resumed = false)
            }
        }
    }

    private fun admit(client: SignalingPeer, peerId: String, resumed: Boolean) {
        member = Member(client, peerId)
        client.send(context.codec.encode(SignalingMessage.JoinAck(resumed)))
        events.onClientJoined()
    }

    private fun reject(client: SignalingPeer, reason: JoinRejectReason) {
        logger.info("Join refused: $reason")
        client.send(context.codec.encode(SignalingMessage.JoinReject(reason)))
        client.close()
    }

    private fun handleGone(client: SignalingPeer, onPurpose: Boolean) {
        val current = member
        // A socket that never joined, or an old socket of a rejoined Client, changes nothing.
        if (current?.peer !== client) {
            return
        }
        member = null
        if (onPurpose) {
            events.onClientLeft()
            return
        }
        absentPeerId = current.peerId
        absenceTimer = context.callThread.postDelayed(Config.RECONNECT_WINDOW_MS) {
            if (!released) {
                absentPeerId = null
                events.onClientLeft()
            }
        }
        events.onClientLost()
    }

    private fun endAbsence() {
        absenceTimer?.cancel()
        absenceTimer = null
        absentPeerId = null
    }
}
