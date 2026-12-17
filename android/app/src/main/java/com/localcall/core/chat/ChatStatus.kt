package com.localcall.core.chat

/** How far a chat message got. */
enum class ChatStatus {
    /** Written on this phone. The other phone did not confirm it yet. */
    PENDING,

    /** The other phone has it. A message that was received is always in this state. */
    DELIVERED,
}
