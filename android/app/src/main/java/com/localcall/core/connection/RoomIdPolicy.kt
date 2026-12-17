package com.localcall.core.connection

import com.localcall.core.common.Config
import java.security.SecureRandom

/**
 * Creates and checks room IDs.
 *
 * The alphabet has no characters that look alike (0 and O, 1 and I and L), because a
 * person reads the ID from one phone and types it on the other.
 */
class RoomIdPolicy(private val random: SecureRandom = SecureRandom()) {

    fun generate(): String =
        buildString(Config.ROOM_ID_LENGTH) {
            repeat(Config.ROOM_ID_LENGTH) { append(ALPHABET[random.nextInt(ALPHABET.length)]) }
        }

    fun isValid(roomId: String): Boolean =
        roomId.length == Config.ROOM_ID_LENGTH && roomId.all { it in ALPHABET }

    private companion object {
        const val ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
    }
}
