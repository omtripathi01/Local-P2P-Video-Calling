package com.localcall.di

import android.content.Context
import android.content.pm.ApplicationInfo
import com.localcall.core.common.LoggerFactory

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
}

private fun Context.isDebuggable(): Boolean =
    (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
