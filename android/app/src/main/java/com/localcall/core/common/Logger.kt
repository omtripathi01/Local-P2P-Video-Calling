package com.localcall.core.common

import android.util.Log

/**
 * The single way to write a log line from native code.
 *
 * Tags have the form "LocalCall/<Area>", so one area can be read alone with
 * `adb logcat -s LocalCall/Call`. JavaScript logs under "LocalCall/JS/<Area>",
 * which keeps both sides readable as one timeline.
 */
class Logger internal constructor(
    private val tag: String,
    private val debugEnabled: Boolean,
) {

    /** Detail that is only useful while developing. Dropped in release builds. */
    fun debug(message: String) {
        if (debugEnabled) {
            Log.d(tag, message)
        }
    }

    fun info(message: String) {
        Log.i(tag, message)
    }

    fun warn(message: String, cause: Throwable? = null) {
        Log.w(tag, message, cause)
    }

    fun error(message: String, cause: Throwable? = null) {
        Log.e(tag, message, cause)
    }
}
