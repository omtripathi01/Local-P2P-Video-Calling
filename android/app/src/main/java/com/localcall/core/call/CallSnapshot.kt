package com.localcall.core.call

import com.localcall.core.common.Revisioned

enum class CallStatus {
    IDLE,

    /** This phone rings the other phone. */
    OUTGOING,

    /** The other phone rings this phone. */
    INCOMING,

    /** Answered. The media path is being set up. */
    CONNECTING,

    /** Audio and video flow. */
    ACTIVE,

    /** The media path stopped working and may come back. */
    RECONNECTING,

    /** The call is over. Held for a moment with the reason, then replaced by [IDLE]. */
    ENDED,
}

/** Why a call ended, from the point of view of this phone. */
enum class CallEndReason {
    LOCAL_HANGUP,
    REMOTE_HANGUP,

    /** The other phone declined our call. */
    DECLINED,

    /** We declined the call. */
    REJECTED,
    BUSY,
    NO_ANSWER,

    /** The caller gave up while the call was ringing here. */
    CANCELLED,
    CONNECTION_LOST,
    FAILED,
}

/**
 * The complete call state at one moment. JavaScript receives a copy of this after
 * every change and shows it. It never works the state out by itself.
 */
data class CallSnapshot(
    override val revision: Long,
    val status: CallStatus,
    val callId: String?,
    /** Set only while [status] is [CallStatus.ENDED]. */
    val endReason: CallEndReason?,
    val microphoneEnabled: Boolean,
    val cameraEnabled: Boolean,
    val frontCamera: Boolean,
    val remoteMicrophoneEnabled: Boolean,
    val remoteCameraEnabled: Boolean,
) : Revisioned<CallSnapshot> {

    override fun withRevision(revision: Long): CallSnapshot = copy(revision = revision)

    companion object {
        val INITIAL = CallSnapshot(
            revision = 0,
            status = CallStatus.IDLE,
            callId = null,
            endReason = null,
            microphoneEnabled = true,
            cameraEnabled = true,
            frontCamera = true,
            remoteMicrophoneEnabled = true,
            remoteCameraEnabled = true,
        )
    }
}
