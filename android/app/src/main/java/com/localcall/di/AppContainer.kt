package com.localcall.di

import android.content.Context
import android.content.pm.ApplicationInfo
import com.localcall.core.common.CallThread
import com.localcall.core.common.LogArea
import com.localcall.core.common.LoggerFactory
import com.localcall.core.connection.ConnectionManager
import com.localcall.core.connection.HostTargetParser
import com.localcall.core.connection.LocalAddressResolver
import com.localcall.core.connection.RoomIdPolicy
import com.localcall.core.signaling.SignalingCodec

/**
 * The composition root of the native side.
 *
 * It builds the core objects once and keeps them for the life of the process, so call
 * state outlives any screen and any reload of the JavaScript runtime. It is the only
 * place where core objects are constructed: every class receives what it needs through
 * its constructor.
 */
class AppContainer(context: Context) {

    private val appContext: Context = context.applicationContext

    val loggerFactory: LoggerFactory = LoggerFactory(debugEnabled = appContext.isDebuggable())

    val callThread: CallThread = CallThread(loggerFactory)

    private val roomIdPolicy = RoomIdPolicy()

    val hostTargetParser: HostTargetParser = HostTargetParser(roomIdPolicy)

    val connectionManager: ConnectionManager = ConnectionManager(
        callThread = callThread,
        codec = SignalingCodec(),
        addressResolver = LocalAddressResolver(loggerFactory.create(LogArea.CONNECTION)),
        roomIdPolicy = roomIdPolicy,
        loggerFactory = loggerFactory,
    )
}

private fun Context.isDebuggable(): Boolean =
    (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
