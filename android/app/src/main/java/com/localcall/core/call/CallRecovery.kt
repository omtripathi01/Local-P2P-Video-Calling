package com.localcall.core.call

import com.localcall.core.common.Config
import com.localcall.core.common.Logger
import com.localcall.core.connection.ConnectionRole
import com.localcall.core.connection.ConnectionSnapshot
import com.localcall.core.connection.ConnectionStatus
import com.localcall.core.connection.PeerChannel
import com.localcall.core.webrtc.MediaSession

/** What [CallRecovery] needs from the owner of the call. */
internal interface CallRecoveryHost {
    val media: MediaSession?

    /** Tells the other phone, then ends the call. */
    fun hangUp(reason: CallEndReason)

    /** Ends the call without a message, for when there is no link to send one over. */
    fun finish(reason: CallEndReason)
}

/**
 * Watches a call after it was set up and keeps it through a loss.
 *
 * A call uses two links, and each can break alone:
 * - the **media path** carries sound and picture. A short gap heals by itself, a longer
 *   one is repaired with a new path, and after [Config.RECONNECT_WINDOW_MS] the call ends.
 * - the **signaling link** carries the small messages. Media does not use it, so an
 *   answered call goes on while that link is being restored.
 *
 * Used on the call thread only.
 */
internal class CallRecovery(
    private val store: CallStateStore,
    private val channel: PeerChannel,
    private val timers: CallTimers,
    private val controls: LocalMediaControls,
    private val logger: Logger,
    private val host: CallRecoveryHost,
) : MediaPathEvents {

    /** True while the signaling link to the other phone is up. */
    private var linkUp = false

    private val status: CallStatus
        get() = store.snapshot.status

    override fun onMediaConnected() {
        timers.cancelConnect()
        timers.cancelReconnect()
        if (status == CallStatus.CONNECTING || status == CallStatus.RECONNECTING) {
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
        val wasUp = status == CallStatus.ACTIVE || status == CallStatus.RECONNECTING
        host.hangUp(if (wasUp) CallEndReason.CONNECTION_LOST else CallEndReason.FAILED)
    }

    /** A camera problem is no reason to end a call. The call goes on with sound. */
    override fun onCameraUnavailable(reason: String) {
        logger.warn("Camera not available: $reason")
        controls.onCameraUnavailable()
    }

    override fun onCameraSwitched(frontCamera: Boolean) {
        store.update { it.copy(frontCamera = frontCamera) }
    }

    fun onConnectionChanged(connection: ConnectionSnapshot) {
        val wasUp = linkUp
        linkUp = connection.peerConnected
        when {
            connection.peerConnected -> if (!wasUp) onLinkRestored()
            connection.status == ConnectionStatus.RECONNECTING -> onLinkInterrupted()
            // The link is gone for good: nothing can be negotiated any more.
            else -> host.finish(CallEndReason.CONNECTION_LOST)
        }
    }

    /** A running call whose media path stopped: show it, and start the two timers. */
    private fun beginReconnecting() {
        if (status != CallStatus.ACTIVE) {
            return
        }
        store.update { it.copy(status = CallStatus.RECONNECTING) }
        timers.startReconnect(
            onRestartDue = ::restartMediaPath,
            onTimeout = { host.hangUp(CallEndReason.CONNECTION_LOST) },
        )
    }

    /**
     * Negotiates a new media path. Only the caller does this, as with the first offer,
     * and only while there is a link to send the offer over.
     */
    private fun restartMediaPath() {
        val isCaller = channel.snapshot.role == ConnectionRole.CLIENT
        if (isCaller && linkUp && status == CallStatus.RECONNECTING) {
            logger.info("Negotiating a new media path")
            host.media?.restartIce()
        }
    }

    /** A call that still rings cannot be answered without the signaling link. */
    private fun onLinkInterrupted() {
        if (status == CallStatus.OUTGOING || status == CallStatus.INCOMING) {
            host.finish(CallEndReason.CONNECTION_LOST)
        }
    }

    /** The other phone may have missed messages while the link was down. */
    private fun onLinkRestored() {
        if (host.media == null) {
            return
        }
        controls.announce()
        restartMediaPath()
    }
}
