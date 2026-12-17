package com.localcall.service

/**
 * The ids of the app's notifications. Posting with an id that is on display replaces
 * that notification, so each kind has its own number, kept in one place.
 */
internal object NotificationIds {
    /** The room, and the call in progress. Shown by the session service. */
    const val SESSION = 1

    /** A ringing call while the app is not on screen. Shown by the session service. */
    const val INCOMING_CALL = 2

    /** A chat message from the other phone. */
    const val MESSAGE = 3
}
