package com.localcall.core.common

/**
 * The one error type that may cross the bridge.
 *
 * The bridge turns it into a promise rejection that carries [ErrorCode.wire].
 * Failures that happen over time (a dropped network, a failed call) are not thrown:
 * they become part of the state.
 */
class AppError(
    val code: ErrorCode,
    message: String,
    cause: Throwable? = null,
) : Exception(message, cause)
