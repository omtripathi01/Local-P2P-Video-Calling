package com.localcall.bridge

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.localcall.bridge.spec.NativeP2PCallSpec
import com.localcall.core.call.CallListener
import com.localcall.core.call.ReactionListener
import com.localcall.core.chat.ChatListener
import com.localcall.core.common.AppError
import com.localcall.core.common.ErrorCode
import com.localcall.core.common.LogArea
import com.localcall.core.connection.ConnectionListener
import com.localcall.core.discovery.DiscoveryListener
import com.localcall.di.AppContainer

/**
 * The Turbo Native Module that JavaScript talks to.
 *
 * It is a translator and holds no state: commands go to the core on the call thread,
 * and core state goes to JavaScript as events. React Native may create this object
 * again (for example on a reload), while the core lives as long as the process.
 *
 * The base class [NativeP2PCallSpec] is generated from `NativeP2PCall.ts`.
 */
class P2PCallModule(
    reactContext: ReactApplicationContext,
    container: AppContainer,
) : NativeP2PCallSpec(reactContext) {

    private val callThread = container.callThread
    private val connection = container.connectionManager
    private val call = container.callManager
    private val discovery = container.discoveryManager
    private val chat = container.chatManager
    private val targetParser = container.hostTargetParser
    private val logger = container.loggerFactory.create(LogArea.BRIDGE)

    private val connectionListener: ConnectionListener = { snapshot ->
        emitOnConnectionSnapshot(snapshot.toWritableMap())
    }

    private val callListener: CallListener = { snapshot ->
        emitOnCallSnapshot(snapshot.toWritableMap())
    }

    private val discoveryListener: DiscoveryListener = { snapshot ->
        emitOnDiscoverySnapshot(snapshot.toWritableMap())
    }

    private val chatListener: ChatListener = { snapshot ->
        emitOnChatSnapshot(snapshot.toWritableMap())
    }

    private val reactionListener: ReactionListener = { reaction ->
        emitOnReaction(reaction.toWritableMap())
    }

    init {
        callThread.post {
            connection.addListener(connectionListener)
            call.addListener(callListener)
            discovery.addListener(discoveryListener)
            chat.addListener(chatListener)
            call.addReactionListener(reactionListener)
        }
    }

    /** Called when React Native destroys this instance. Without this, listeners would pile up. */
    override fun invalidate() {
        callThread.post {
            connection.removeListener(connectionListener)
            call.removeListener(callListener)
            discovery.removeListener(discoveryListener)
            chat.removeListener(chatListener)
            call.removeReactionListener(reactionListener)
            // A search belongs to a screen. Without JavaScript there is no screen to show it.
            discovery.stopBrowsing()
        }
        super.invalidate()
    }

    override fun getConnectionSnapshot(promise: Promise) {
        callThread.post { promise.resolve(connection.snapshot.toWritableMap()) }
    }

    override fun startLocalServer(promise: Promise) = runCommand(promise) { connection.startHost() }

    override fun stopLocalServer(promise: Promise) = runCommand(promise) { connection.stopHost() }

    override fun connectToHost(ip: String, port: Double, roomId: String, promise: Promise) =
        runCommand(promise) { connection.connect(targetParser.parse(ip, port.toInt(), roomId)) }

    override fun disconnectFromHost(promise: Promise) = runCommand(promise) { connection.disconnect() }

    override fun getCallSnapshot(promise: Promise) {
        callThread.post { promise.resolve(call.snapshot.toWritableMap()) }
    }

    override fun startVideoCall(promise: Promise) = runCommand(promise) { call.startCall() }

    override fun acceptCall(promise: Promise) = runCommand(promise) { call.acceptCall() }

    override fun rejectCall(promise: Promise) = runCommand(promise) { call.rejectCall() }

    override fun endCall(promise: Promise) = runCommand(promise) { call.endCall() }

    override fun getDiscoverySnapshot(promise: Promise) {
        callThread.post { promise.resolve(discovery.snapshot.toWritableMap()) }
    }

    override fun startDiscovery(promise: Promise) = runCommand(promise) { discovery.startBrowsing() }

    override fun stopDiscovery(promise: Promise) = runCommand(promise) { discovery.stopBrowsing() }

    override fun toggleMicrophone(promise: Promise) = runCommand(promise) { call.toggleMicrophone() }

    override fun toggleCamera(promise: Promise) = runCommand(promise) { call.toggleCamera() }

    override fun switchCamera(promise: Promise) = runCommand(promise) { call.switchCamera() }

    override fun getChatSnapshot(promise: Promise) {
        callThread.post { promise.resolve(chat.snapshot.toWritableMap()) }
    }

    override fun sendChatMessage(text: String, promise: Promise) = runCommand(promise) { chat.send(text) }

    override fun setChatOpen(open: Boolean, promise: Promise) = runCommand(promise) { chat.setOpen(open) }

    override fun sendReaction(emoji: String, promise: Promise) = runCommand(promise) { call.sendReaction(emoji) }

    /**
     * Runs one command on the call thread and settles the promise.
     *
     * This is the boundary of the native side: no exception may escape to React Native.
     * A refusal from the core keeps its error code. Anything else is a bug and is
     * reported as E_UNKNOWN.
     */
    private fun runCommand(promise: Promise, command: () -> Unit) {
        callThread.post {
            try {
                command()
                promise.resolve(null)
            } catch (error: AppError) {
                logger.info("Command refused: ${error.code.wire} (${error.message})")
                promise.reject(error.code.wire, error.message, error)
            } catch (error: Exception) {
                logger.error("Command failed", error)
                promise.reject(ErrorCode.UNKNOWN.wire, error.message, error)
            }
        }
    }
}
