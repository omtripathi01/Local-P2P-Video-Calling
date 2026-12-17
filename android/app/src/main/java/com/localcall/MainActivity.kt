package com.localcall

import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.view.WindowManager
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultReactActivityDelegate
import com.localcall.core.call.CallListener
import com.localcall.core.call.CallStatus
import com.localcall.core.common.AppError
import com.localcall.core.common.LogArea
import com.swmansion.rnscreens.fragment.restoration.RNScreensFragmentFactory

/**
 * The one screen of the app. React Native draws everything inside it.
 *
 * Two things happen here in Kotlin, because they must work before JavaScript runs,
 * and while the phone is locked:
 * - **Answer from the notification.** The "Answer" button starts this activity with
 *   [ACTION_ANSWER_CALL]. The call is answered once the activity is on screen.
 * - **Calls over the lock screen.** While a call exists, the activity is shown on top
 *   of the lock screen and keeps the screen on. When the call is over, the lock
 *   screen is back in charge.
 */
class MainActivity : ReactActivity() {

    private val container by lazy { (application as MainApplication).container }
    private val logger by lazy { container.loggerFactory.create(LogArea.APP) }

    /** The call the user asked to answer from the notification. Null when there is no such request. */
    private var callIdToAnswer: String? = null

    /** True while the activity is allowed on top of the lock screen. */
    private var overLockScreen = false

    // Called on the call thread. The window belongs to the main thread.
    private val callListener: CallListener = { call ->
        val callExists = call.status != CallStatus.IDLE
        runOnUiThread { showOverLockScreen(callExists) }
    }

    /** Name of the root component registered from JavaScript in index.js. */
    override fun getMainComponentName(): String = "LocalCall"

    override fun createReactActivityDelegate(): ReactActivityDelegate =
        DefaultReactActivityDelegate(this, mainComponentName)

    /**
     * react-native-screens restores its own fragments. Without this factory the app
     * can crash when Android recreates the activity.
     */
    override fun onCreate(savedInstanceState: Bundle?) {
        supportFragmentManager.fragmentFactory = RNScreensFragmentFactory()
        super.onCreate(savedInstanceState)
        // A recreated activity gets its old intent again. Only a fresh start may answer.
        if (savedInstanceState == null) {
            takeAnswerRequest(intent)
        }
        val callManager = container.callManager
        container.callThread.post {
            callManager.addListener(callListener)
            // A call may ring already: the notification can be what started this activity.
            callListener(callManager.snapshot)
        }
    }

    /** The activity exists already (launch mode `singleTask`) and is started again. */
    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        takeAnswerRequest(intent)
    }

    /** Android calls this after `onCreate` and after `onNewIntent`, when the activity is on screen. */
    override fun onResume() {
        super.onResume()
        answerRequestedCall()
    }

    override fun onDestroy() {
        val callManager = container.callManager
        container.callThread.post { callManager.removeListener(callListener) }
        super.onDestroy()
    }

    private fun takeAnswerRequest(intent: Intent?) {
        if (intent == null || intent.action != ACTION_ANSWER_CALL) {
            return
        }
        // The recent apps list starts the app with its old intent. That is not a tap on "Answer".
        if (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY != 0) {
            return
        }
        callIdToAnswer = intent.getStringExtra(EXTRA_CALL_ID)
    }

    /**
     * Answers the call the notification named, once. The request is used up here, so
     * nothing answers a second time.
     *
     * A refused answer (for example: no permission for the camera yet) is logged, and
     * the call keeps ringing. The incoming call screen is on display by now, and the
     * user answers there.
     */
    private fun answerRequestedCall() {
        val callId = callIdToAnswer ?: return
        callIdToAnswer = null
        val callManager = container.callManager
        container.callThread.post {
            val call = callManager.snapshot
            if (call.status != CallStatus.INCOMING || call.callId != callId) {
                logger.info("The call to answer does not ring any more")
                return@post
            }
            try {
                callManager.acceptCall()
            } catch (error: AppError) {
                logger.warn("The call could not be answered from the notification", error)
            }
        }
    }

    private fun showOverLockScreen(show: Boolean) {
        if (isDestroyed || show == overLockScreen) {
            return
        }
        overLockScreen = show
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setTurnScreenOn(show)
            setShowWhenLocked(show)
        } else {
            setLockScreenFlags(show)
        }
        // A ringing call must stay visible for as long as it rings.
        if (show) {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        } else {
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
        }
    }

    // Before Android 8.1 the lock screen is controlled through these window flags.
    @Suppress("DEPRECATION")
    private fun setLockScreenFlags(show: Boolean) {
        val flags = WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON
        if (show) {
            window.addFlags(flags)
        } else {
            window.clearFlags(flags)
        }
    }

    companion object {
        /** Start the activity with this action to answer the ringing call. */
        const val ACTION_ANSWER_CALL = "com.localcall.action.ANSWER_CALL"

        /** The id of the call to answer, so that an old request cannot answer a newer call. */
        const val EXTRA_CALL_ID = "com.localcall.extra.CALL_ID"
    }
}
