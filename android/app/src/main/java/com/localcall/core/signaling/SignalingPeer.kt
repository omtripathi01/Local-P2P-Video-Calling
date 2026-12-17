package com.localcall.core.signaling

import com.localcall.core.common.Logger
import org.java_websocket.WebSocket
import org.java_websocket.exceptions.WebsocketNotConnectedException

/** One open WebSocket to the other phone, as the Host sees it. */
interface SignalingPeer {
    fun send(text: String)

    fun close()
}

/** Hides the WebSocket library type from the rest of the core. */
internal class SocketPeer(
    private val socket: WebSocket,
    private val logger: Logger,
) : SignalingPeer {

    override fun send(text: String) {
        try {
            socket.send(text)
        } catch (error: WebsocketNotConnectedException) {
            // The link closed between the decision to send and the send itself.
            logger.warn("Message not sent: the socket is closed", error)
        }
    }

    override fun close() {
        socket.close()
    }
}
