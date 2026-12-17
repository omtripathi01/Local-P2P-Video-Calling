package com.localcall.core.connection

import com.localcall.core.common.AppError
import com.localcall.core.common.CallThread
import com.localcall.core.common.Config
import com.localcall.core.common.ErrorCode
import com.localcall.core.common.LogArea
import com.localcall.core.common.LoggerFactory
import com.localcall.core.signaling.SignalingCodec
import com.localcall.core.signaling.SignalingMessage

/**
 * Owns the link between the two phones: hosting a room, or joining one.
 *
 * It is the single writer of the connection state. Commands come in as method calls
 * and throw [AppError] when they are refused. Everything that happens later is
 * published as a new [ConnectionSnapshot].
 *
 * To the call layer and the chat layer it is a [PeerChannel]: a way to exchange
 * messages with the other phone, whichever role this phone has.
 *
 * Every method must be called on the call thread.
 */
class ConnectionManager(
    private val callThread: CallThread,
    codec: SignalingCodec,
    private val addressResolver: LocalAddressResolver,
    private val roomIdPolicy: RoomIdPolicy,
    private val networkBinder: LocalNetworkBinder,
    loggerFactory: LoggerFactory,
) : PeerChannel {

    private val logger = loggerFactory.create(LogArea.CONNECTION)
    private val sessionContext = SessionContext(callThread, codec, logger, networkBinder)
    private val store = ConnectionStateStore(logger)
    private var hostSession: HostSession? = null
    private var clientLink: ClientLink? = null
    private var callMessageHandler: CallMessageHandler? = null
    private var chatMessageHandler: ChatMessageHandler? = null

    override val snapshot: ConnectionSnapshot
        get() = store.snapshot

    override fun addListener(listener: ConnectionListener) = store.addListener(listener)

    override fun removeListener(listener: ConnectionListener) = store.removeListener(listener)

    override fun send(message: SignalingMessage.CallMessage): Boolean = sendToPeer(message)

    override fun send(message: SignalingMessage.ChatSignal): Boolean = sendToPeer(message)

    override fun setCallMessageHandler(handler: CallMessageHandler?) {
        callMessageHandler = handler
    }

    override fun setChatMessageHandler(handler: ChatMessageHandler?) {
        chatMessageHandler = handler
    }

    fun startHost() {
        callThread.checkOnThread()
        requireFreeFor(ConnectionRole.HOST)
        val address = addressResolver.resolve()
            ?: throw AppError(ErrorCode.NO_NETWORK, "This phone has no local network address")
        val roomId = roomIdPolicy.generate()
        val port = Config.DEFAULT_SIGNALING_PORT
        // The server socket must be created while the process is bound to no network.
        // A socket created under a binding answers only through that network object,
        // and Android makes a new object each time Wi-Fi returns: the room would then
        // stay unreachable after a Wi-Fi drop. The binding follows when a Client joins.
        networkBinder.unbind()
        store.update {
            ConnectionSnapshot.INITIAL.copy(
                role = ConnectionRole.HOST,
                status = ConnectionStatus.STARTING,
                roomId = roomId,
                hostAddress = address,
                port = port,
            )
        }
        hostSession = HostSession(roomId, port, sessionContext, hostEvents).also { it.start() }
    }

    /** Safe to call when nothing is running. */
    fun stopHost() {
        callThread.checkOnThread()
        when (snapshot.role) {
            ConnectionRole.NONE -> Unit
            ConnectionRole.HOST -> reset()
            ConnectionRole.CLIENT -> throw AppError(ErrorCode.INVALID_STATE, "This phone is not hosting")
        }
    }

    fun connect(target: HostTarget) {
        callThread.checkOnThread()
        requireFreeFor(ConnectionRole.CLIENT)
        store.update {
            ConnectionSnapshot.INITIAL.copy(
                role = ConnectionRole.CLIENT,
                status = ConnectionStatus.CONNECTING,
                roomId = target.roomId,
                hostAddress = target.ip,
                port = target.port,
            )
        }
        clientLink = ClientLink(target, sessionContext, clientEvents).also { it.start() }
    }

    /** Safe to call when nothing is running. */
    fun disconnect() {
        callThread.checkOnThread()
        when (snapshot.role) {
            ConnectionRole.NONE -> Unit
            ConnectionRole.CLIENT -> reset()
            ConnectionRole.HOST -> throw AppError(ErrorCode.INVALID_STATE, "This phone is hosting")
        }
    }

    /** Ends whatever is running, in either role. Used when the app itself is going away. */
    fun shutdown() {
        callThread.checkOnThread()
        if (snapshot.role != ConnectionRole.NONE) {
            reset()
        }
    }

    /** A new session may start from rest, or from a failure (the user tries again). */
    private fun requireFreeFor(wanted: ConnectionRole) {
        val current = snapshot
        if (current.status == ConnectionStatus.FAILED) {
            releaseSessions()
            return
        }
        when (current.role) {
            ConnectionRole.NONE -> Unit
            wanted -> throw AppError(ErrorCode.ALREADY_RUNNING, "Already active as ${current.role}")
            else -> throw AppError(ErrorCode.INVALID_STATE, "Busy as ${current.role}")
        }
    }

    /** Whichever session is running delivers the message. With none, nothing is sent. */
    private fun sendToPeer(message: SignalingMessage): Boolean {
        callThread.checkOnThread()
        return hostSession?.send(message) ?: clientLink?.send(message) ?: false
    }

    private fun reset() {
        releaseSessions()
        store.update { ConnectionSnapshot.INITIAL }
    }

    private fun releaseSessions() {
        hostSession?.release()
        hostSession = null
        clientLink?.release()
        clientLink = null
        networkBinder.unbind()
    }

    private fun fail(code: ErrorCode) {
        releaseSessions()
        store.update { it.copy(status = ConnectionStatus.FAILED, peerConnected = false, error = code) }
    }

    private val hostEvents = object : HostSessionEvents {
        override fun onListening() {
            store.update { it.copy(status = ConnectionStatus.LISTENING) }
        }

        override fun onServerFailed(error: Exception) {
            logger.error("Signaling server failed", error)
            fail(ErrorCode.SERVER_START_FAILED)
        }

        override fun onClientJoined() {
            // Bound on every join: media sockets are opened after this point, and after
            // Wi-Fi returned Android has a new network object.
            snapshot.hostAddress?.let { networkBinder.bindToNetworkOf(it) }
            store.update { it.copy(status = ConnectionStatus.CONNECTED, peerConnected = true) }
        }

        override fun onClientLost() {
            store.update { it.copy(status = ConnectionStatus.RECONNECTING, peerConnected = false) }
        }

        override fun onClientLeft() {
            store.update { it.copy(status = ConnectionStatus.LISTENING, peerConnected = false) }
        }

        override fun onCallMessage(message: SignalingMessage.CallMessage) {
            callMessageHandler?.invoke(message)
        }

        override fun onChatMessage(message: SignalingMessage.ChatSignal) {
            chatMessageHandler?.invoke(message)
        }
    }

    private val clientEvents = object : ClientLinkEvents {
        override fun onJoined() {
            store.update { it.copy(status = ConnectionStatus.CONNECTED, peerConnected = true) }
        }

        override fun onReconnecting() {
            store.update { it.copy(status = ConnectionStatus.RECONNECTING, peerConnected = false) }
        }

        override fun onFailed(code: ErrorCode) {
            fail(code)
        }

        override fun onCallMessage(message: SignalingMessage.CallMessage) {
            callMessageHandler?.invoke(message)
        }

        override fun onChatMessage(message: SignalingMessage.ChatSignal) {
            chatMessageHandler?.invoke(message)
        }
    }
}
