package com.localcall.core.common

import java.util.concurrent.Executors
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.asCoroutineDispatcher
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch

/**
 * The one thread on which connection and call state is read and changed.
 *
 * Events reach the core from many threads: JavaScript commands, WebSocket threads,
 * WebRTC threads, Android callbacks and timers. Each of them posts its work here, so
 * the work runs one piece at a time, in order. The state then needs no locks, and two
 * events can never interleave half-way.
 */
class CallThread(loggerFactory: LoggerFactory) {

    private val logger = loggerFactory.create(LogArea.APP)

    @Volatile
    private var thread: Thread? = null

    private val executor = Executors.newSingleThreadExecutor { runnable ->
        Thread(runnable, THREAD_NAME).also { thread = it }
    }

    // SupervisorJob: one failed task does not cancel the tasks after it.
    private val scope = CoroutineScope(SupervisorJob() + executor.asCoroutineDispatcher())

    /** Runs [task] on the call thread, after the tasks that are already waiting. */
    fun post(task: () -> Unit) {
        scope.launch { runGuarded(task) }
    }

    /**
     * Runs [task] on the call thread after [delayMs]. Cancel the returned [Job] to stop
     * a timer that is no longer needed.
     */
    fun postDelayed(delayMs: Long, task: () -> Unit): Job =
        scope.launch {
            delay(delayMs)
            runGuarded(task)
        }

    /** Fails fast when state is touched from another thread. */
    fun checkOnThread() {
        check(Thread.currentThread() === thread) { "This code must run on the call thread" }
    }

    private fun runGuarded(task: () -> Unit) {
        try {
            task()
        } catch (error: Exception) {
            // A boundary: an unexpected failure is logged and the thread keeps working.
            logger.error("Task failed on the call thread", error)
        }
    }

    private companion object {
        const val THREAD_NAME = "LocalCall-CallThread"
    }
}
