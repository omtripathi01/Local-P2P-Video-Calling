package com.localcall.core.chat

import com.localcall.core.common.AppError
import com.localcall.core.common.CallThread
import com.localcall.core.common.Config
import com.localcall.core.common.ErrorCode
import com.localcall.core.common.LogArea
import com.localcall.core.common.LoggerFactory
import com.localcall.core.common.SnapshotStore
import com.localcall.core.connection.ConnectionSnapshot
import com.localcall.core.connection.ConnectionStatus
import com.localcall.core.connection.PeerChannel
import com.localcall.core.signaling.SignalingMessage
import java.util.UUID

typealias ChatListener = (ChatSnapshot) -> Unit

/**
 * Owns the text chat between the two phones of a room.
 *
 * It is the single writer of the chat state. Commands come in as method calls and throw
 * [AppError] when they are refused. Every change is published as a new [ChatSnapshot].
 *
 * Delivery is "at least once". A message of this phone stays [ChatStatus.PENDING] until
 * the other phone confirms it. When the link drops and returns, every pending message
 * is sent again. The other phone may then get a message twice: it knows the ID and
 * drops the copy, and it confirms again, because the first confirmation may be the
 * part that was lost.
 *
 * The conversation lives in memory and belongs to the room: it is emptied when the
 * room is left. A short drop of the link does not empty it.
 *
 * Every method must be called on the call thread.
 */
class ChatManager(
    private val callThread: CallThread,
    private val channel: PeerChannel,
    loggerFactory: LoggerFactory,
    private val now: () -> Long = System::currentTimeMillis,
    private val newId: () -> String = { UUID.randomUUID().toString() },
) {

    private val logger = loggerFactory.create(LogArea.CHAT)
    private val store = SnapshotStore(ChatSnapshot.INITIAL)

    /** True while the chat is on screen. A message that arrives then is not counted as unread. */
    private var onScreen = false
    private var peerWasConnected = false

    val snapshot: ChatSnapshot
        get() = store.snapshot

    init {
        callThread.post {
            channel.setChatMessageHandler(::onMessage)
            channel.addListener(::onConnectionChanged)
            // A room may already be open when this object is created.
            peerWasConnected = channel.snapshot.peerConnected
            followRoom(isInRoomWithPeer(channel.snapshot.status))
        }
    }

    fun addListener(listener: ChatListener) = store.addListener(listener)

    fun removeListener(listener: ChatListener) = store.removeListener(listener)

    /**
     * Adds [text] to the conversation and sends it. Without a link the message waits
     * and goes out when the link returns.
     */
    fun send(text: String) {
        callThread.checkOnThread()
        val trimmed = text.trim()
        if (trimmed.isEmpty()) {
            throw AppError(ErrorCode.INVALID_ARGUMENT, "A message needs some text")
        }
        if (trimmed.length > Config.CHAT_MAX_LENGTH) {
            throw AppError(ErrorCode.INVALID_ARGUMENT, "A message has at most ${Config.CHAT_MAX_LENGTH} characters")
        }
        if (!isInRoomWithPeer(channel.snapshot.status)) {
            throw AppError(ErrorCode.NOT_CONNECTED, "There is no phone to chat with")
        }
        val message = ChatMessage(
            id = newId(),
            text = trimmed,
            sentAt = now(),
            mine = true,
            status = ChatStatus.PENDING,
        )
        publish(snapshot.messages + message, snapshot.unreadCount)
        if (channel.snapshot.peerConnected) {
            channel.send(message.toSignal())
        }
    }

    /** Tells whether the chat is on screen. Opening it marks every message as read. */
    fun setOpen(open: Boolean) {
        callThread.checkOnThread()
        onScreen = open
        if (open && snapshot.unreadCount > 0) {
            publish(snapshot.messages, unreadCount = 0)
        }
    }

    private fun onMessage(message: SignalingMessage.ChatSignal) {
        when (message) {
            is SignalingMessage.ChatText -> onText(message)
            is SignalingMessage.ChatAck -> onAck(message.id)
        }
    }

    private fun onText(message: SignalingMessage.ChatText) {
        // Confirmed every time, also for a copy: the sender repeats until it hears this.
        channel.send(SignalingMessage.ChatAck(message.id))
        val current = snapshot
        if (current.messages.any { it.id == message.id }) {
            logger.debug("Dropped a message that arrived twice")
            return
        }
        val received = ChatMessage(
            id = message.id,
            text = message.text,
            sentAt = message.sentAt,
            mine = false,
            status = ChatStatus.DELIVERED,
        )
        publish(current.messages + received, if (onScreen) current.unreadCount else current.unreadCount + 1)
    }

    private fun onAck(id: String) {
        val current = snapshot
        if (current.messages.none { it.isPending() && it.id == id }) {
            return
        }
        val updated = current.messages.map { message ->
            if (message.isPending() && message.id == id) message.copy(status = ChatStatus.DELIVERED) else message
        }
        publish(updated, current.unreadCount)
    }

    private fun onConnectionChanged(connection: ConnectionSnapshot) {
        followRoom(isInRoomWithPeer(connection.status))
        val linkReturned = connection.peerConnected && !peerWasConnected
        peerWasConnected = connection.peerConnected
        if (linkReturned) {
            sendPendingAgain()
        }
    }

    /** In the order in which they were written, so the other phone shows them in that order. */
    private fun sendPendingAgain() {
        val pending = snapshot.messages.filter { it.isPending() }
        if (pending.isEmpty()) {
            return
        }
        logger.info("The link is back: ${pending.size} waiting message(s) are sent again")
        pending.forEach { channel.send(it.toSignal()) }
    }

    /**
     * Keeps the chat in step with the room. With a second phone in the room the chat is
     * available. When the room is left the conversation ends with it.
     */
    private fun followRoom(inRoom: Boolean) {
        val current = snapshot
        val wasEmpty = current.messages.isEmpty() && current.unreadCount == 0
        if (current.available == inRoom && (inRoom || wasEmpty)) {
            return
        }
        if (inRoom) {
            store.publish(current.copy(available = true))
            return
        }
        if (!wasEmpty) {
            logger.info("The room was left: the conversation is emptied")
        }
        store.publish(current.copy(messages = emptyList(), unreadCount = 0, available = false))
    }

    /** The one place that changes the state. It also keeps the conversation at its size limit. */
    private fun publish(messages: List<ChatMessage>, unreadCount: Int) {
        store.publish(
            snapshot.copy(messages = messages.takeLast(Config.CHAT_MAX_MESSAGES), unreadCount = unreadCount),
        )
    }

    /** A room with a second phone in it. During a short drop of the link the room still stands. */
    private fun isInRoomWithPeer(status: ConnectionStatus): Boolean =
        when (status) {
            ConnectionStatus.CONNECTED, ConnectionStatus.RECONNECTING -> true
            ConnectionStatus.IDLE,
            ConnectionStatus.STARTING,
            ConnectionStatus.LISTENING,
            ConnectionStatus.CONNECTING,
            ConnectionStatus.FAILED,
            -> false
        }

    private fun ChatMessage.isPending(): Boolean = mine && status == ChatStatus.PENDING

    private fun ChatMessage.toSignal(): SignalingMessage.ChatText = SignalingMessage.ChatText(id, text, sentAt)
}
