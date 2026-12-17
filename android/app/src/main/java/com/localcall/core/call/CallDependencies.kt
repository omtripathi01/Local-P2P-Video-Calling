package com.localcall.core.call

import com.localcall.core.audio.AudioRouter
import com.localcall.core.common.CallThread
import com.localcall.core.common.LoggerFactory
import com.localcall.core.connection.PeerChannel
import com.localcall.core.webrtc.MediaSessionFactory

/**
 * What the call layer needs from outside. Built once by the application container.
 *
 * Each entry is an interface or a small class, so the call logic can run against
 * stand-ins: a channel that records what was sent, a media factory with no camera.
 */
class CallDependencies(
    val callThread: CallThread,
    val channel: PeerChannel,
    val mediaFactory: MediaSessionFactory,
    val audioRouter: AudioRouter,
    val permissions: MediaPermissionChecker,
    val loggerFactory: LoggerFactory,
)
