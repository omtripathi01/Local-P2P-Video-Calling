package com.localcall.core.call

import com.localcall.core.common.AppError
import com.localcall.core.common.Config
import com.localcall.core.common.ErrorCode
import com.localcall.core.common.LogArea
import com.localcall.core.connection.ConnectionRole
import com.localcall.core.connection.ConnectionSnapshot
import com.localcall.core.connection.ConnectionStatus
import com.localcall.core.signaling.CallRejectReason
import com.localcall.core.signaling.SignalingMessage
import com.localcall.core.webrtc.MediaSession
import java.util.UUID

/**
 * Owns the call: ringing, answering, connecting, and ending.
 *
 * It is the single writer of the call state. Commands come in as method calls and throw
 * [AppError] when they are refused. Everything that happens later (the other phone
 * answers, the media connects, the link drops) is published as a new [CallSnapshot].
 *
 * The Client is always the caller: it rings, and after the Host answers it creates the
 * offer. With fixed roles the two phones can never both make an offer at once.
 *
 * Every method must be called on the call thread.
 */
class CallManager(dependencies: CallDependencies) {

    private val callThread = dependencies.callThread
    private val channel = dependencies.channel
    private val mediaFactory = dependencies.mediaFactory
    private val audioRouter = dependencies.audioRouter
    private val permissions = dependencies.permissions
    private val logger = dependencies.loggerFactory.create(LogArea.CALL)
    private val store = CallStateStore(logger)
    private val timers = CallTimers(callThread)
    private var media: MediaSession? = null

    /** True while the signaling link to the other phone is up. */
    private var linkUp = false

    private val mediaPathEvents = object : MediaPathEvents {
        override fun onMediaConnected() {
            timers.cancelConnect()
            timers.cancelReconnect()
            if (snapshot.status == CallStatus.CONNECTING || snapshot.status == CallStatus.RECONNECTING) {
                store.update { it.copy(status = CallStatus.ACTIVE) }
                // Both phones state their microphone and camera once the path is up.
                controls.announce()
            }
        }

        override fun onMediaDisconnected() = beginReconnecting()

        override fun onMediaPathLost() {
            beginReconnecting()
            restartMediaPath()
        }

        override fun onMediaFailed(reason: String) {
            logger.warn("Media failed: $reason")
            hangUp(if (isMediaUp()) CallEndReason.CONNECTION_LOST else CallEndReason.FAILED)
        }

        /** A camera problem is no reason to end a call. The call goes on with sound. */
        override fun onCameraUnavailable(reason: String) {
            logger.warn("Camera not available: $reason")
            controls.onCameraUnavailable()
        }

        override fun onCameraSwitched(frontCamera: Boolean) {
            store.update { it.copy(frontCamera = frontCamera) }
        }
    }

    private val negotiation = CallNegotiation(channel, mediaPathEvents) { snapshot.callId }
    private val controls = LocalMediaControls(store, channel) { media }

    val snapshot: CallSnapshot
        get() = store.snapshot

    init {
        callThread.post {
            channel.setCallMessageHandler(::onMessage)
            channel.addListener(::onConnectionChanged)
            audioRouter.setInterruptionListener(controls::onAudioInterrupted)
        }
    }

    fun addListener(listener: CallListener) = store.addListener(listener)

    fun removeListener(listener: CallListener) = store.removeListener(listener)

    /** Client: rings the Host. */
    fun startCall() {
        callThread.checkOnThread()
        requireStatus(CallStatus.IDLE)
        val connection = channel.snapshot
        if (connection.role != ConnectionRole.CLIENT) {
            throw AppError(ErrorCode.INVALID_STATE, "Only the phone that joined a room starts a call")
        }
        if (!connection.peerConnected) {
            throw AppError(ErrorCode.NOT_CONNECTED, "Not connected to a Host")
        }
        permissions.requireGranted()
        // The camera opens before the state changes: when it fails, there is no call to undo.
        val session = openLocalMedia()
        val callId = UUID.randomUUID().toString()
        store.update {
            CallSnapshot.INITIAL.copy(status = CallStatus.OUTGOING, callId = callId, frontCamera = session.isFrontCamera)
        }
        channel.send(SignalingMessage.CallRequest(callId))
        timers.startRing { hangUp(CallEndReason.NO_ANSWER) }
    }

    /** Host: answers the ringing call. Without permission the call keeps ringing. */
    fun acceptCall() {
        callThread.checkOnThread()
        requireStatus(CallStatus.INCOMING)
        permissions.requireGranted()
        val callId = snapshot.callId ?: throw AppError(ErrorCode.INVALID_STATE, "There is no call to answer")
        timers.cancelRing()
        try {
            val session = openLocalMedia()
            session.openPeerConnection()
            store.update { it.copy(frontCamera = session.isFrontCamera) }
        } catch (error: AppError) {
            // The command was accepted. What went wrong afterwards is told through the state.
            logger.error("The call could not be answered", error)
            hangUp(CallEndReason.FAILED)
            return
        }
        beginConnecting()
        channel.send(SignalingMessage.CallAccept(callId))
    }

    /** Host: declines the ringing call. */
    fun rejectCall() {
        callThread.checkOnThread()
        requireStatus(CallStatus.INCOMING)
        snapshot.callId?.let { channel.send(SignalingMessage.CallReject(it, CallRejectReason.DECLINED)) }
        finish(CallEndReason.REJECTED)
    }

    /** Either side: ends the call, or stops it while it rings. Safe when there is no call. */
    fun endCall() {
        callThread.checkOnThread()
        when (snapshot.status) {
            CallStatus.IDLE, CallStatus.ENDED -> Unit
            CallStatus.INCOMING -> rejectCall()
            CallStatus.OUTGOING, CallStatus.CONNECTING, CallStatus.ACTIVE, CallStatus.RECONNECTING,
            -> hangUp(CallEndReason.LOCAL_HANGUP)
        }
    }

    fun toggleMicrophone() {
        callThread.checkOnThread()
        controls.toggleMicrophone()
    }

    fun toggleCamera() {
        callThread.checkOnThread()
        controls.toggleCamera()
    }

    /** The result arrives as a new snapshot with `frontCamera` changed. */
    fun switchCamera() {
        callThread.checkOnThread()
        controls.switchCamera()
    }

    /**
     * The app went to the background or came back. In the background the camera is
     * closed and the call goes on with sound only.
     */
    fun onAppVisibilityChanged(visible: Boolean) {
        callThread.checkOnThread()
        controls.onAppVisibilityChanged(visible)
    }

    private fun onMessage(message: SignalingMessage.CallMessage) {
        when {
            message is SignalingMessage.CallRequest -> onCallRequest(message.callId)
            // A late message of a call that is already over must not touch the next call.
            message.callId != snapshot.callId -> logger.debug("Dropped a message of another call")
            else -> onCurrentCallMessage(message)
        }
    }

    private fun onCallRequest(callId: String) {
        if (callId == snapshot.callId) {
            return
        }
        val free = snapshot.status == CallStatus.IDLE && channel.snapshot.role == ConnectionRole.HOST
        if (!free) {
            channel.send(SignalingMessage.CallReject(callId, CallRejectReason.BUSY))
            return
        }
        store.update { CallSnapshot.INITIAL.copy(status = CallStatus.INCOMING, callId = callId) }
        timers.startRing(Config.RING_TIMEOUT_GRACE_MS) { hangUp(CallEndReason.NO_ANSWER) }
    }

    private fun onCurrentCallMessage(message: SignalingMessage.CallMessage) {
        when (message) {
            is SignalingMessage.CallAccept -> onCallAccepted()
            is SignalingMessage.CallReject -> onCallRejected(message.reason)
            is SignalingMessage.CallEnd -> {
                val ringingHere = snapshot.status == CallStatus.INCOMING
                finish(if (ringingHere) CallEndReason.CANCELLED else CallEndReason.REMOTE_HANGUP)
            }
            is SignalingMessage.MediaState -> store.update {
                it.copy(remoteMicrophoneEnabled = message.microphoneEnabled, remoteCameraEnabled = message.cameraEnabled)
            }
            is SignalingMessage.NegotiationMessage -> media?.let { negotiation.onRemote(message, it) }
            is SignalingMessage.CallRequest -> Unit
        }
    }

    /** Client: the Host answered. The Client now makes the offer. */
    private fun onCallAccepted() {
        val session = media
        if (snapshot.status != CallStatus.OUTGOING || session == null) {
            return
        }
        timers.cancelRing()
        try {
            session.openPeerConnection()
        } catch (error: AppError) {
            logger.error("The connection could not be opened", error)
            hangUp(CallEndReason.FAILED)
            return
        }
        beginConnecting()
        session.createOffer()
    }

    private fun onCallRejected(reason: CallRejectReason) {
        if (snapshot.status != CallStatus.OUTGOING) {
            return
        }
        val endReason = when (reason) {
            CallRejectReason.DECLINED -> CallEndReason.DECLINED
            CallRejectReason.BUSY -> CallEndReason.BUSY
        }
        finish(endReason)
    }

    private fun beginConnecting() {
        store.update { it.copy(status = CallStatus.CONNECTING) }
        audioRouter.activate()
        timers.startConnect { hangUp(CallEndReason.FAILED) }
    }

    /**
     * A running call whose media path stopped. The call is kept for
     * [Config.RECONNECT_WINDOW_MS]: a short gap heals by itself, a longer one is
     * repaired with a new path, and after the window the call ends.
     */
    private fun beginReconnecting() {
        if (snapshot.status != CallStatus.ACTIVE) {
            return
        }
        store.update { it.copy(status = CallStatus.RECONNECTING) }
        timers.startReconnect(
            onRestartDue = ::restartMediaPath,
            onTimeout = { hangUp(CallEndReason.CONNECTION_LOST) },
        )
    }

    /**
     * Negotiates a new media path. Only the caller does this, as with the first offer,
     * and only while there is a link to send the offer over.
     */
    private fun restartMediaPath() {
        val isCaller = channel.snapshot.role == ConnectionRole.CLIENT
        if (isCaller && linkUp && snapshot.status == CallStatus.RECONNECTING) {
            logger.info("Negotiating a new media path")
            media?.restartIce()
        }
    }

    private fun onConnectionChanged(connection: ConnectionSnapshot) {
        val wasUp = linkUp
        linkUp = connection.peerConnected
        when {
            connection.peerConnected -> if (!wasUp) onLinkRestored()
            connection.status == ConnectionStatus.RECONNECTING -> onLinkInterrupted()
            // The link is gone for good: nothing can be negotiated any more.
            else -> finish(CallEndReason.CONNECTION_LOST)
        }
    }

    /**
     * The signaling link dropped and is being restored. Media does not use that link, so
     * an answered call goes on. A call that still rings cannot be answered without it.
     */
    private fun onLinkInterrupted() {
        if (snapshot.status == CallStatus.OUTGOING || snapshot.status == CallStatus.INCOMING) {
            finish(CallEndReason.CONNECTION_LOST)
        }
    }

    /** The other phone may have missed messages while the link was down. */
    private fun onLinkRestored() {
        if (media == null) {
            return
        }
        controls.announce()
        restartMediaPath()
    }

    private fun isMediaUp(): Boolean =
        snapshot.status == CallStatus.ACTIVE || snapshot.status == CallStatus.RECONNECTING

    private fun openLocalMedia(): MediaSession {
        val session = mediaFactory.create(negotiation)
        try {
            session.startLocalMedia()
        } catch (error: Exception) {
            session.release()
            throw AppError(ErrorCode.MEDIA_FAILED, "Camera or microphone could not start", error)
        }
        media = session
        return session
    }

    private fun requireStatus(expected: CallStatus) {
        if (snapshot.status != expected) {
            throw AppError(ErrorCode.INVALID_STATE, "Not possible while the call is ${snapshot.status}")
        }
    }

    /** Tells the other phone, then ends the call here. */
    private fun hangUp(reason: CallEndReason) {
        snapshot.callId?.let { channel.send(SignalingMessage.CallEnd(it)) }
        finish(reason)
    }

    /**
     * The single way out of a call, whatever the reason: publish why it ended, give
     * every resource back, return to rest.
     */
    private fun finish(reason: CallEndReason) {
        if (snapshot.status == CallStatus.IDLE || snapshot.status == CallStatus.ENDED) {
            return
        }
        timers.cancelAll()
        store.update { it.copy(status = CallStatus.ENDED, endReason = reason) }
        releaseCall()
        store.update { CallSnapshot.INITIAL }
    }

    private fun releaseCall() {
        media?.release()
        media = null
        audioRouter.deactivate()
        controls.reset()
    }
}
