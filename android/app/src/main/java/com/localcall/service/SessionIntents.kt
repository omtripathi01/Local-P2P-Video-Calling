package com.localcall.service

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import com.localcall.MainActivity

/**
 * The actions a notification can start, as `PendingIntent`s.
 *
 * A `PendingIntent` is a permission slip: it lets Android carry out the action later,
 * in the name of this app, when the user taps. Every one is immutable, so no other app
 * can change what it does.
 */
class SessionIntents(context: Context) {

    private val appContext = context.applicationContext

    /** Brings the app back on the screen it was on, as a tap on the app icon does. */
    fun openApp(): PendingIntent =
        activity(
            REQUEST_OPEN,
            Intent(appContext, MainActivity::class.java)
                .setAction(Intent.ACTION_MAIN)
                .addCategory(Intent.CATEGORY_LAUNCHER),
        )

    /**
     * Opens the app and answers the call [callId].
     *
     * It starts the activity directly. Since Android 12 a tap on a notification may not
     * go through a service that then starts an activity.
     */
    fun answerCall(callId: String?): PendingIntent =
        activity(
            REQUEST_ANSWER,
            Intent(appContext, MainActivity::class.java)
                .setAction(MainActivity.ACTION_ANSWER_CALL)
                .putExtra(MainActivity.EXTRA_CALL_ID, callId),
        )

    fun declineCall(): PendingIntent = service(REQUEST_DECLINE, SessionForegroundService.ACTION_DECLINE_CALL)

    fun endCall(): PendingIntent = service(REQUEST_END, SessionForegroundService.ACTION_END_CALL)

    fun leaveRoom(): PendingIntent = service(REQUEST_LEAVE, SessionForegroundService.ACTION_LEAVE_ROOM)

    private fun activity(requestCode: Int, intent: Intent): PendingIntent =
        PendingIntent.getActivity(
            appContext,
            requestCode,
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP),
            FLAGS,
        )

    private fun service(requestCode: Int, action: String): PendingIntent =
        PendingIntent.getService(
            appContext,
            requestCode,
            SessionForegroundService.intent(appContext, action),
            FLAGS,
        )

    private companion object {
        // UPDATE_CURRENT: "Answer" must always carry the call that rings now.
        const val FLAGS = PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE

        // Android tells PendingIntents apart by this number, so each action has its own.
        const val REQUEST_OPEN = 1
        const val REQUEST_ANSWER = 2
        const val REQUEST_DECLINE = 3
        const val REQUEST_END = 4
        const val REQUEST_LEAVE = 5
    }
}
