package com.localcall.core.lifecycle

import android.app.Activity
import android.app.Application
import android.os.Bundle

/**
 * Tells whether the app is on screen.
 *
 * It counts started activities: more than zero means visible. `onStart` and `onStop`
 * are used, not `onResume` and `onPause`: a permission dialog or the notification
 * shade pauses an activity but does not stop it, and neither should count as "the app
 * went to the background".
 *
 * [onChanged] is called on the main thread, and only when the answer changes.
 */
class AppVisibilityMonitor(private val onChanged: (visible: Boolean) -> Unit) : Application.ActivityLifecycleCallbacks {

    private var startedActivities = 0

    fun register(application: Application) {
        application.registerActivityLifecycleCallbacks(this)
    }

    override fun onActivityStarted(activity: Activity) {
        startedActivities++
        if (startedActivities == 1) {
            onChanged(true)
        }
    }

    override fun onActivityStopped(activity: Activity) {
        startedActivities = (startedActivities - 1).coerceAtLeast(0)
        // A rotation stops and starts the activity in one go. It is not a trip to the background.
        if (startedActivities == 0 && !activity.isChangingConfigurations) {
            onChanged(false)
        }
    }

    override fun onActivityCreated(activity: Activity, savedInstanceState: Bundle?) = Unit

    override fun onActivityResumed(activity: Activity) = Unit

    override fun onActivityPaused(activity: Activity) = Unit

    override fun onActivitySaveInstanceState(activity: Activity, outState: Bundle) = Unit

    override fun onActivityDestroyed(activity: Activity) = Unit
}
