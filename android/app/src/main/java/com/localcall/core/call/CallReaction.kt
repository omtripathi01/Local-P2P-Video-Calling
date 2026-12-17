package com.localcall.core.call

/**
 * One emoji that a phone showed during the call.
 *
 * It is an event and not state: it is shown for a moment and then forgotten, so it is
 * not part of the call snapshot. [id] is made on this phone and only tells two
 * reactions apart on the screen. [mine] is true when this phone sent the emoji.
 */
data class CallReaction(
    val id: String,
    val emoji: String,
    val mine: Boolean,
)
