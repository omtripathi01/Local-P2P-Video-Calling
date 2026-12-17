package com.localcall.core.discovery

import com.localcall.core.common.Config

/**
 * How a room appears on the network. The advertiser writes these values and the
 * browser reads them, so both use this one place.
 *
 * A service has a name and a small table of text attributes. The room ID is in both:
 * the attribute is the reliable source, and the name makes the service readable in
 * any network tool.
 */
internal object ServiceNaming {

    /** Key of the text attribute that carries the room ID. */
    const val ROOM_ATTRIBUTE = "room"

    private const val NAME_PREFIX = "LocalCall-"

    fun nameOf(roomId: String): String = NAME_PREFIX + roomId

    /**
     * Reads the room ID back from a service name. Used when the attribute is missing.
     *
     * The network may add a suffix such as " (2)" to make a name unique, so only the
     * characters directly after the prefix are taken.
     */
    fun roomOf(serviceName: String): String? {
        if (!serviceName.startsWith(NAME_PREFIX)) {
            return null
        }
        val roomId = serviceName.removePrefix(NAME_PREFIX).take(Config.ROOM_ID_LENGTH)
        return roomId.takeIf { it.length == Config.ROOM_ID_LENGTH }
    }
}
