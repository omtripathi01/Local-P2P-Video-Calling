package com.localcall.core.chat

import com.localcall.core.common.Revisioned

/**
 * The complete conversation at one moment. JavaScript receives a copy of this after
 * every change and shows it. It never works the state out by itself.
 */
data class ChatSnapshot(
    override val revision: Long,
    /** Oldest first, in the order in which this phone wrote or received them. */
    val messages: List<ChatMessage>,
    /** Messages that arrived while the chat was not on screen. */
    val unreadCount: Int,
    /**
     * True while a second phone is in the room, so a message can be written. The room
     * still stands during a short drop of the link: a message written then waits.
     */
    val available: Boolean,
) : Revisioned<ChatSnapshot> {

    override fun withRevision(revision: Long): ChatSnapshot = copy(revision = revision)

    companion object {
        val INITIAL = ChatSnapshot(revision = 0, messages = emptyList(), unreadCount = 0, available = false)
    }
}
