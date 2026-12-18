package com.localcall.core.discovery

import com.localcall.core.common.Config
import com.localcall.core.common.Logger
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.InetSocketAddress
import java.net.SocketException

/**
 * Host side of the direct search: answers a phone that asks "is a room here?".
 *
 * Android's discovery (NSD) is built on multicast packets, and some access points
 * and phones drop those. This is a second way that needs no multicast: the
 * searching phone sends a small question to every address of its own network, and
 * a Host answers the sender directly with its room code and port.
 *
 * The answer contains nothing that the Host screen does not show. Used on the call
 * thread only; the waiting itself runs on a thread of its own.
 */
internal class LanBeacon(private val logger: Logger) {

    private var socket: DatagramSocket? = null

    /** Starts answering for this room. A call while it already answers replaces the room. */
    fun start(roomId: String, port: Int) {
        stop()
        val opened = try {
            DatagramSocket(null).apply {
                reuseAddress = true
                bind(InetSocketAddress(Config.LAN_SEARCH_PORT))
            }
        } catch (error: SocketException) {
            // Not shown to the user: NSD and manual entry still work.
            logger.warn("The direct search cannot be answered", error)
            return
        }
        socket = opened
        val answer = LanSearchWire.answer(roomId, port)
        Thread({ serve(opened, answer) }, THREAD_NAME).apply { isDaemon = true }.start()
        logger.info("Answering the direct search for room $roomId")
    }

    fun stop() {
        socket?.close()
        socket = null
    }

    private fun serve(opened: DatagramSocket, answer: ByteArray) {
        val buffer = ByteArray(LanSearchWire.MAX_PACKET_BYTES)
        try {
            while (!opened.isClosed) {
                val packet = DatagramPacket(buffer, buffer.size)
                opened.receive(packet)
                if (LanSearchWire.isQuestion(packet)) {
                    opened.send(DatagramPacket(answer, answer.size, packet.address, packet.port))
                }
            }
        } catch (error: Exception) {
            // Closing the socket ends the wait with an exception. That is the normal stop.
            if (!opened.isClosed) {
                logger.warn("The direct search answer stopped", error)
            }
        }
    }

    private companion object {
        const val THREAD_NAME = "LocalCall-beacon"
    }
}
