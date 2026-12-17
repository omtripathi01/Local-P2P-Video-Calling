package com.localcall.core.signaling

import com.localcall.core.common.Config
import com.localcall.core.common.Logger
import com.localcall.core.common.Releasable
import com.localcall.core.common.safely
import java.net.URI
import org.java_websocket.client.WebSocketClient
import org.java_websocket.drafts.Draft_6455
import org.java_websocket.exceptions.WebsocketNotConnectedException
import org.java_websocket.handshake.ServerHandshake

/**
 * Events of the Client's link to the Host.
 *
 * They arrive on threads of the WebSocket library. The receiver must move the work to
 * the call thread before it touches any state.
 */
interface SignalingClientListener {
    fun onOpened()

    fun onMessage(text: String)

    /** The link is closed, or could not be opened. [cause] is the last error, if there was one. */
    fun onClosed(cause: Exception?)
}

/** The WebSocket connection from the Client app to the Host. It only moves text. */
class SignalingClient(
    host: String,
    port: Int,
    private val listener: SignalingClientListener,
    private val logger: Logger,
) : Releasable {

    private var released = false

    @Volatile
    private var lastError: Exception? = null

    private val socket = object : WebSocketClient(
        URI("ws", null, host, port, null, null, null),
        Draft_6455(),
        null,
        Config.SOCKET_CONNECT_TIMEOUT_MS.toInt(),
    ) {
        override fun onOpen(handshake: ServerHandshake?) {
            listener.onOpened()
        }

        override fun onMessage(message: String) {
            listener.onMessage(message)
        }

        override fun onClose(code: Int, reason: String?, remote: Boolean) {
            listener.onClosed(lastError)
        }

        override fun onError(error: Exception) {
            lastError = error
        }
    }

    fun connect() {
        socket.setConnectionLostTimeout(Config.KEEP_ALIVE_INTERVAL_SECONDS)
        socket.setTcpNoDelay(true)
        socket.connect()
    }

    fun send(text: String) {
        try {
            socket.send(text)
        } catch (error: WebsocketNotConnectedException) {
            logger.warn("Message not sent: the socket is closed", error)
        }
    }

    override fun release() {
        if (released) {
            return
        }
        released = true
        safely(logger, "close signaling client") { socket.close() }
    }
}
