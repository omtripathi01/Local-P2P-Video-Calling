package com.localcall.core.common

/** Creates [Logger] instances. Built once in the application container. */
class LoggerFactory(private val debugEnabled: Boolean) {

    fun create(area: LogArea): Logger = Logger("$ROOT_TAG/${area.label}", debugEnabled)

    private companion object {
        const val ROOT_TAG = "LocalCall"
    }
}
