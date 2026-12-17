package com.localcall.core.webrtc

import android.content.Context
import com.localcall.core.common.CallThread
import com.localcall.core.common.LogArea
import com.localcall.core.common.Logger
import com.localcall.core.common.LoggerFactory

/**
 * What every media session needs from outside. Built once by the application container.
 *
 * The engine is [Lazy]: the WebRTC native library is loaded when the first call or the
 * first video view needs it, not when the app starts.
 */
class MediaDependencies(
    val context: Context,
    val engine: Lazy<WebRtcEngine>,
    val videoRouter: VideoRouter,
    val callThread: CallThread,
    loggerFactory: LoggerFactory,
) {
    val logger: Logger = loggerFactory.create(LogArea.WEBRTC)
}
