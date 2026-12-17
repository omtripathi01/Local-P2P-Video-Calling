package com.localcall.service

import android.content.Context
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.localcall.R
import com.localcall.core.chat.ChatListener
import com.localcall.core.chat.ChatManager
import com.localcall.core.chat.ChatMessage
import com.localcall.core.chat.ChatSnapshot
import com.localcall.core.common.CallThread
import com.localcall.core.common.Logger
import com.localcall.core.common.Releasable
import com.localcall.core.lifecycle.AppVisibilityMonitor
import com.localcall.core.lifecycle.VisibilityListener

/**
 * Shows a notification for a chat message from the other phone, when the app is not
 * on screen. On screen, the app shows the message itself.
 *
 * There is one notification at most. A newer message replaces the text of the older
 * one. It goes away when the user taps it, when the app comes back on screen, or when
 * the conversation is emptied (the room was left).
 */
class MessageNotifier(
    context: Context,
    private val callThread: CallThread,
    private val chatManager: ChatManager,
    private val appVisibility: AppVisibilityMonitor,
    private val channels: NotificationChannels,
    private val intents: SessionIntents,
    private val logger: Logger,
) : Releasable {

    private val appContext = context.applicationContext
    private val notificationManager = NotificationManagerCompat.from(appContext)

    /** The messages of the other phone that were seen already. Call thread only. */
    private var knownIds = emptySet<String>()

    private val chatListener: ChatListener = { snapshot -> onChatChanged(snapshot) }

    // Called on the main thread. Removing a notification is safe from any thread.
    private val visibilityListener: VisibilityListener = { visible ->
        if (visible) {
            remove()
        }
    }

    init {
        appVisibility.addListener(visibilityListener)
        callThread.post {
            // What is in the conversation now is old news.
            knownIds = idsFromOtherPhone(chatManager.snapshot)
            chatManager.addListener(chatListener)
        }
    }

    override fun release() {
        appVisibility.removeListener(visibilityListener)
        callThread.post { chatManager.removeListener(chatListener) }
        remove()
    }

    private fun onChatChanged(snapshot: ChatSnapshot) {
        val known = knownIds
        knownIds = idsFromOtherPhone(snapshot)
        if (snapshot.messages.isEmpty()) {
            remove()
            return
        }
        val newest = snapshot.messages.lastOrNull { !it.mine && it.id !in known } ?: return
        if (appVisibility.isVisible) {
            return
        }
        show(newest, snapshot.unreadCount)
        // The app may have come on screen in this very moment.
        if (appVisibility.isVisible) {
            remove()
        }
    }

    private fun idsFromOtherPhone(snapshot: ChatSnapshot): Set<String> =
        snapshot.messages.filterNot { it.mine }.map { it.id }.toSet()

    private fun show(message: ChatMessage, unreadCount: Int) {
        if (!notificationManager.areNotificationsEnabled()) {
            logger.debug("Message not announced: notifications are switched off")
            return
        }
        channels.ensureCreated()
        val count = unreadCount.coerceAtLeast(1)
        val notification = NotificationCompat.Builder(appContext, NotificationChannels.MESSAGES)
            .setSmallIcon(R.drawable.ic_message_notification)
            .setContentTitle(appContext.resources.getQuantityString(R.plurals.message_notification_title, count, count))
            .setContentText(message.text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message.text))
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setContentIntent(intents.openApp())
            .setAutoCancel(true)
            .build()
        try {
            notificationManager.notify(NotificationIds.MESSAGE, notification)
        } catch (error: SecurityException) {
            // The user took the permission away between the check and this line.
            logger.warn("The message notification could not be shown", error)
        }
    }

    private fun remove() {
        notificationManager.cancel(NotificationIds.MESSAGE)
    }
}
