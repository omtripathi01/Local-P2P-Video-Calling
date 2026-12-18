package com.localcall.core.discovery

import com.localcall.core.common.CallThread
import com.localcall.core.common.Config
import com.localcall.core.common.Logger
import com.localcall.core.common.Releasable
import java.net.DatagramPacket
import java.net.DatagramSocket
import java.net.Inet4Address
import java.net.InetAddress
import java.net.NetworkInterface

/**
 * Client side of the direct search: asks every address of the own network for a room.
 *
 * It does not depend on multicast (see [LanBeacon]). While it runs, a question goes
 * to each address that shares the first three numbers with this phone's own address,
 * again and again. A Host answers, and is reported with the address the answer came
 * from. A Host that stops answering is dropped after a few rounds.
 *
 * One instance is one search: create, [start], [release]. The results arrive on the
 * call thread.
 */
internal class LanProbe(
    private val callThread: CallThread,
    private val logger: Logger,
    private val onHostsChanged: (List<DiscoveredHost>) -> Unit,
) : Releasable {

    private var socket: DatagramSocket? = null
    private val lastHeard = mutableMapOf<String, Long>()
    private val hosts = mutableMapOf<String, DiscoveredHost>()

    fun start() {
        val opened = try {
            DatagramSocket().apply { broadcast = true }
        } catch (error: Exception) {
            logger.warn("The direct search could not start", error)
            return
        }
        socket = opened
        Thread({ ask(opened) }, "$THREAD_NAME-ask").apply { isDaemon = true }.start()
        Thread({ listen(opened) }, "$THREAD_NAME-listen").apply { isDaemon = true }.start()
        logger.info("Direct search started")
    }

    override fun release() {
        socket?.close()
        socket = null
    }

    private fun ask(opened: DatagramSocket) {
        try {
            while (!opened.isClosed) {
                for (target in targets()) {
                    val question = LanSearchWire.question
                    opened.send(DatagramPacket(question, question.size, target, Config.LAN_SEARCH_PORT))
                }
                Thread.sleep(Config.LAN_SEARCH_INTERVAL_MS)
                callThread.post { dropSilentHosts() }
            }
        } catch (error: Exception) {
            if (!opened.isClosed) {
                logger.warn("The direct search stopped asking", error)
            }
        }
    }

    private fun listen(opened: DatagramSocket) {
        val buffer = ByteArray(LanSearchWire.MAX_PACKET_BYTES)
        try {
            while (!opened.isClosed) {
                val packet = DatagramPacket(buffer, buffer.size)
                opened.receive(packet)
                val host = LanSearchWire.parseAnswer(packet) ?: continue
                callThread.post { remember(host) }
            }
        } catch (error: Exception) {
            if (!opened.isClosed) {
                logger.warn("The direct search stopped listening", error)
            }
        }
    }

    private fun remember(host: DiscoveredHost) {
        if (socket == null) {
            return
        }
        lastHeard[host.roomId] = System.currentTimeMillis()
        if (hosts[host.roomId] != host) {
            hosts[host.roomId] = host
            logger.info("Direct search found room ${host.roomId} at ${host.address}")
            onHostsChanged(hosts.values.toList())
        }
    }

    private fun dropSilentHosts() {
        val limit = System.currentTimeMillis() - Config.LAN_SEARCH_FORGET_AFTER_MS
        val silent = lastHeard.filterValues { it < limit }.keys
        if (socket != null && silent.isNotEmpty()) {
            silent.forEach {
                lastHeard.remove(it)
                hosts.remove(it)
            }
            onHostsChanged(hosts.values.toList())
        }
    }

    /** The broadcast address, and every other address in the own block of 256. */
    private fun targets(): List<InetAddress> =
        ownAddresses().flatMap { own ->
            val bytes = own.address
            (1..LAST_HOST)
                .filter { it != (bytes[LAST_INDEX].toInt() and BYTE_MASK) }
                .map { InetAddress.getByAddress(byteArrayOf(bytes[0], bytes[1], bytes[2], it.toByte())) }
        } + InetAddress.getByAddress(BROADCAST)

    private fun ownAddresses(): List<Inet4Address> =
        NetworkInterface.getNetworkInterfaces()
            ?.toList()
            .orEmpty()
            .filter { it.isUp && !it.isLoopback }
            .flatMap { it.inetAddresses.toList() }
            .filterIsInstance<Inet4Address>()
            .filter { it.isSiteLocalAddress }

    private companion object {
        const val THREAD_NAME = "LocalCall-probe"
        const val LAST_HOST = 254
        const val LAST_INDEX = 3
        const val BYTE_MASK = 0xFF
        val BROADCAST = byteArrayOf(-1, -1, -1, -1)
    }
}
