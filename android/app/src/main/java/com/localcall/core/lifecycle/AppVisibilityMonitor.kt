package com.localcall.core.lifecycle

import android.app.Activity
import android.app.Application
import android.os.Bundle
import java.util.concurrent.CopyOnWriteArraySet

/** Receives true when the app comes on screen and false when it leaves. Called on the main thread. */
typealias VisibilityListener = (visible: Boolean) -> Unit

/**
 * Tells whether the app is on screen.
 *
 * It counts started activities: more than zero means visible. `onStart` and `onStop`
 * are used, not `onResume` and `onPause`: a permission dialog or the notification
 * shade pauses an activity but does not stop it, and neither should count as "the app
 * went to the background".
 *
 * Several parts of the app need the answer (the call, the session service, the message
 * notification), so any number of listeners can register. A listener is called on the
 * main thread, and only when the answer changes. [isVisible] can be read from any thread.
 */
class AppVisibilityMonitor : Application.ActivityLifecycleCallbacks {

    @Volatile
    var isVisible: Boolean = false
        private set

    private var startedActivities = 0

    // Listeners are added from other threads and called on the main thread.
    private val listeners = CopyOnWriteArraySet<VisibilityListener>()

    fun register(application: Application) {
        application.registerActivityLifecycleCallbacks(this)
    }

    fun unregister(application: Application) {
        application.unregisterActivityLifecycleCallbacks(this)
    }

    fun addListener(listener: VisibilityListener) {
        listeners.add(listener)
    }

    fun removeListener(listener: VisibilityListener) {
        listeners.remove(listener)
    }

    override fun onActivityStarted(activity: Activity) {
        startedActivities++
        if (startedActivities == 1) {
            publish(true)
        }
    }

    override fun onActivityStopped(activity: Activity) {
        startedActivities = (startedActivities - 1).coerceAtLeast(0)
        // A rotation stops and starts the activity in one go. It is not a trip to the background.
        if (startedActivities == 0 && !activity.isChangingConfigurations) {
            publish(false)
        }
    }

    private fun publish(visible: Boolean) {
        if (visible == isVisible) {
            return
        }
        isVisible = visible
        listeners.forEach { it(visible) }
    }

    override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit

    override fun onActivityResumed(activity: Activity) = Unit

    override fun onActivityPaused(activity: Activity) = Unit

    override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit

    override fun onActivityDestroyed(activity: Activity) = Unit
}
