package com.localcall.core.connection

import com.localcall.core.common.AppError
import com.localcall.core.common.ErrorCode

/** Where a Client connects: the Host's address and the room it wants to join. */
data class HostTarget(val ip: String, val port: Int, val roomId: String)

/**
 * Builds a [HostTarget] from values that came across the bridge.
 *
 * JavaScript validates them first for the user's benefit. The core checks them again
 * because it does not trust its caller.
 */
class HostTargetParser(private val roomIdPolicy: RoomIdPolicy) {

    fun parse(ip: String, port: Int, roomId: String): HostTarget {
        val normalisedRoomId = roomId.trim().uppercase()
        if (!isIpv4(ip.trim())) {
            throw AppError(ErrorCode.INVALID_ARGUMENT, "Not an IPv4 address: $ip")
        }
        if (port !in PORT_RANGE) {
            throw AppError(ErrorCode.INVALID_ARGUMENT, "Port out of range: $port")
        }
        if (!roomIdPolicy.isValid(normalisedRoomId)) {
            throw AppError(ErrorCode.INVALID_ARGUMENT, "Not a room ID: $roomId")
        }
        return HostTarget(ip.trim(), port, normalisedRoomId)
    }

    private fun isIpv4(text: String): Boolean {
        val parts = text.split('.')
        return parts.size == IPV4_PARTS && parts.all { part ->
            part.length in 1..3 && part.all(Char::isDigit) && part.toInt() <= MAX_OCTET
        }
    }

    private companion object {
        val PORT_RANGE = 1..65_535
        const val IPV4_PARTS = 4
        const val MAX_OCTET = 255
    }
}
