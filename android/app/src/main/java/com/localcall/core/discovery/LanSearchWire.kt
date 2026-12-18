package com.localcall.core.discovery

import com.localcall.core.common.Config
import java.net.DatagramPacket

/** The two small text packets of the direct search, and nothing else. */
internal object LanSearchWire {
    const val MAX_PACKET_BYTES = 64

    private const val QUESTION = "LOCALCALL1?"
    private const val ANSWER_PREFIX = "LOCALCALL1 "
    private const val SEPARATOR = " "
    private const val ANSWER_PARTS = 2
    private const val MAX_PORT = 65535

    val question: ByteArray = QUESTION.toByteArray(Charsets.US_ASCII)

    fun answer(roomId: String, port: Int): ByteArray =
        "$ANSWER_PREFIX$roomId$SEPARATOR$port".toByteArray(Charsets.US_ASCII)

    fun isQuestion(packet: DatagramPacket): Boolean = textOf(packet) == QUESTION

    /** Reads an answer. Null for anything that is not a well-formed answer. */
    fun parseAnswer(packet: DatagramPacket): DiscoveredHost? {
        val text = textOf(packet)
        if (!text.startsWith(ANSWER_PREFIX)) {
            return null
        }
        val parts = text.removePrefix(ANSWER_PREFIX).split(SEPARATOR)
        val roomId = parts.firstOrNull().orEmpty()
        val port = parts.getOrNull(1)?.toIntOrNull() ?: return null
        val address = packet.address?.hostAddress ?: return null
        val wellFormed = parts.size == ANSWER_PARTS &&
            roomId.length == Config.ROOM_ID_LENGTH &&
            roomId.all { it.isLetterOrDigit() } &&
            port in 1..MAX_PORT
        return if (wellFormed) DiscoveredHost(ServiceNaming.nameOf(roomId), roomId, address, port) else null
    }

    private fun textOf(packet: DatagramPacket): String =
        String(packet.data, packet.offset, packet.length, Charsets.US_ASCII)
}
