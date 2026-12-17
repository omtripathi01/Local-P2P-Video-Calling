package com.localcall.core.call

import com.localcall.core.common.AppError
import com.localcall.core.common.Config
import com.localcall.core.common.ErrorCode
import com.localcall.core.common.Logger
import com.localcall.core.connection.PeerChannel
import com.localcall.core.signaling.SignalingMessage
import java.util.UUID
import java.util.concurrent.TimeUnit

typealias ReactionListener = (CallReaction) -> Unit

/**
 * The emoji reactions of a call: sends this phone's reactions, and tells the listeners
 * about the reactions of both phones.
 *
 * Only the emojis of [Config.REACTION_EMOJIS] are allowed. Reactions that come too
 * fast after each other are dropped, so a finger that hammers the button does not
 * flood the link or the other screen.
 *
 * [CallManager] decides whether there is a call to react to. This class does the rest.
 *
 * Used on the call thread only.
 */
internal class CallReactions(
    private val channel: PeerChannel,
    private val logger: Logger,
    /** A clock that only moves forward, in milliseconds. A change of the phone's time does not move it. */
    private val now: () -> Long = { TimeUnit.NANOSECONDS.toMillis(System.nanoTime()) },
    private val newId: () -> String = { UUID.randomUUID().toString() },
) {

    private val listeners = mutableSetOf<ReactionListener>()
    private var lastSentAt: Long? = null

    fun addListener(listener: ReactionListener) {
        listeners.add(listener)
    }

    fun removeListener(listener: ReactionListener) {
        listeners.remove(listener)
    }

    /** Sends [emoji] to the other phone and shows it here as well. */
    fun send(callId: String, emoji: String) {
        if (emoji !in Config.REACTION_EMOJIS) {
            throw AppError(ErrorCode.INVALID_ARGUMENT, "This emoji is not one of the reactions")
        }
        val time = now()
        val previous = lastSentAt
        if (previous != null && time - previous < Config.REACTION_MIN_INTERVAL_MS) {
            logger.debug("Dropped a reaction that came too fast")
            return
        }
        // Not shown here when it cannot reach the other phone: both screens show the same.
        if (!channel.send(SignalingMessage.Reaction(callId, emoji))) {
            throw AppError(ErrorCode.NOT_CONNECTED, "The reaction could not be sent")
        }
        lastSentAt = time
        emit(emoji, mine = true)
    }

    /** The other phone sent [emoji]. The codec already refused anything outside the allowed set. */
    fun onRemote(emoji: String) {
        emit(emoji, mine = false)
    }

    private fun emit(emoji: String, mine: Boolean) {
        val reaction = CallReaction(newId(), emoji, mine)
        // Copy: a listener may remove itself while it is being called.
        listeners.toList().forEach { it(reaction) }
    }
}
