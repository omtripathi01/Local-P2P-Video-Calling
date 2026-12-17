package com.localcall.core.common

/**
 * Runs one cleanup step. A failure is logged and does not stop the steps after it.
 */
inline fun safely(logger: Logger, step: String, block: () -> Unit) {
    try {
        block()
    } catch (error: Exception) {
        logger.warn("Cleanup step failed: $step", error)
    }
}
