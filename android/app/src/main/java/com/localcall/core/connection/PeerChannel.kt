package com.localcall.core.connection

import com.localcall.core.signaling.SignalingMessage

typealias CallMessageHandler = (SignalingMessage.CallMessage) -> Unit

typealias ChatMessageHandler = (SignalingMessage.ChatSignal) -> Unit

/**
 * The link to the other phone, as the layers above the connection see it.
 *
 * The call layer and the chat layer depend on this small interface and not on
 * [ConnectionManager]. They do not know whether this phone is the Host or the Client,
 * or how the link works.
 */
interface PeerChannel {
    val snapshot: ConnectionSnapshot

    fun addListener(listener: ConnectionListener)

    fun removeListener(listener: ConnectionListener)

    /** Sends [message] to the other phone. Returns false when no phone is in the room. */
    fun send(message: SignalingMessage.CallMessage): Boolean

    /** Sends [message] to the other phone. Returns false when no phone is in the room. */
    fun send(message: SignalingMessage.ChatSignal): Boolean

    /** The one receiver of call messages from the other phone. Null removes it. */
    fun setCallMessageHandler(handler: CallMessageHandler?)

    /** The one receiver of chat messages from the other phone. Null removes it. */
    fun setChatMessageHandler(handler: ChatMessageHandler?)
}
