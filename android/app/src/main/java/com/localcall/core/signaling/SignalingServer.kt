package com.localcall.core.signaling

import com.localcall.core.common.Config
import com.localcall.core.common.Logger
import com.localcall.core.common.Releasable
import com.localcall.core.common.safely
import java.net.InetSocketAddress
import org.java_websocket.WebSocket
import org.java_websocket.handshake.ClientHandshake
import org.java_websocket.server.WebSocketServer

/**
 * Events of the signaling server.
 *
 * They arrive on threads of the WebSocket library. The receiver must move the work to
 * the call thread before it touches any state.
 */
interface SignalingServerListener {
    fun onServerStarted()

    fun onServerFailed(error: Exception)

    fun onClientConnected(client: SignalingPeer)

    fun onClientMessage(client: SignalingPeer, text: String)

    fun onClientDisconnected(client: SignalingPeer)
}

/**
 * The WebSocket server that runs inside the Host app.
 *
 * It only moves text: it knows nothing about rooms or calls.
 */
class SignalingServer(
    port: Int,
    private val listener: SignalingServerListener,
    private val logger: Logger,
) : Releasable {

    private var released = false

    private val server = object : WebSocketServer(InetSocketAddress(port)) {
        override fun onStart() {
            listener.onServerStarted()
        }

        override fun onOpen(socket: WebSocket, handshake: ClientHandshake?) {
            val peer = SocketPeer(socket, logger)
            socket.setAttachment(peer)
            listener.onClientConnected(peer)
        }

        override fun onMessage(socket: WebSocket, message: String) {
            peerOf(socket)?.let { listener.onClientMessage(it, message) }
        }

        override fun onClose(socket: WebSocket, code: Int, reason: String?, remote: Boolean) {
            peerOf(socket)?.let { listener.onClientDisconnected(it) }
        }

        override fun onError(socket: WebSocket?, error: Exception) {
            // Without a socket the error belongs to the server itself, for example a
            // port that is already in use.
            if (socket == null) {
                listener.onServerFailed(error)
            } else {
                logger.warn("Client socket error", error)
            }
        }
    }

    fun start() {
        // Lets the server start again at once after a stop, while the old socket lingers.
        server.setReuseAddr(true)
        // Sends a ping at this interval and closes a link that does not answer.
        server.setConnectionLostTimeout(Config.KEEP_ALIVE_INTERVAL_SECONDS)
        server.setTcpNoDelay(true)
        server.start()
    }

    override fun release() {
        if (released) {
            return
        }
        released = true
        safely(logger, "stop signaling server") { server.stop(STOP_TIMEOUT_MS) }
    }

    private fun peerOf(socket: WebSocket): SignalingPeer? = socket.getAttachment<SignalingPeer?>()

    private companion object {
        const val STOP_TIMEOUT_MS = 1_000
    }
}
