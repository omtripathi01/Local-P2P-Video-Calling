package com.localcall.core.connection

import com.localcall.core.common.CallThread
import com.localcall.core.common.Logger
import com.localcall.core.signaling.SignalingCodec

/** What every session needs from outside. Grouped so that constructors stay short. */
data class SessionContext(
    val callThread: CallThread,
    val codec: SignalingCodec,
    val logger: Logger,
    val networkBinder: LocalNetworkBinder,
)
