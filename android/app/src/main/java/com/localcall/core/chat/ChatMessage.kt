package com.localcall.core.chat

/**
 * One message of the conversation.
 *
 * [id] is made by the phone that wrote the message and is the same on both phones.
 * [sentAt] is the clock of that phone, in milliseconds since 1970. [mine] is true when
 * this phone wrote the message.
 */
data class ChatMessage(
    val id: String,
    val text: String,
    val sentAt: Long,
    val mine: Boolean,
    val status: ChatStatus,
)
