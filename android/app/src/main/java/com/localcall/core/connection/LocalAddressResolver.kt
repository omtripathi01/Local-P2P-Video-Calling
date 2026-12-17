package com.localcall.core.connection

import com.localcall.core.common.Logger
import java.net.Inet4Address
import java.net.NetworkInterface
import java.net.SocketException

/**
 * Finds this phone's IPv4 address on the local network.
 *
 * It reads the network interfaces directly. Android's "active network" is not enough:
 * on the phone that provides a hotspot the active network is mobile data, and the
 * address the other phone needs belongs to the hotspot interface.
 */
class LocalAddressResolver(private val logger: Logger) {

    fun resolve(): String? =
        try {
            NetworkInterface.getNetworkInterfaces()
                ?.toList()
                .orEmpty()
                .filter { it.isUp && !it.isLoopback && !isCellular(it.name) }
                .sortedBy { rank(it.name) }
                .firstNotNullOfOrNull { localAddressOf(it) }
        } catch (error: SocketException) {
            logger.warn("Could not read the network interfaces", error)
            null
        }

    private fun localAddressOf(networkInterface: NetworkInterface): String? =
        networkInterface.inetAddresses
            .toList()
            .filterIsInstance<Inet4Address>()
            .firstOrNull { it.isSiteLocalAddress }
            ?.hostAddress

    /** Wi-Fi and hotspot interfaces first, then wired, then anything else. */
    private fun rank(name: String): Int =
        when {
            WIFI_PREFIXES.any { name.startsWith(it) } -> 0
            name.startsWith(ETHERNET_PREFIX) -> 1
            else -> 2
        }

    /** A mobile data interface can carry a private address too. The other phone cannot reach it. */
    private fun isCellular(name: String): Boolean = CELLULAR_PREFIXES.any { name.contains(it) }

    private companion object {
        val WIFI_PREFIXES = listOf("wlan", "swlan", "ap", "softap")
        const val ETHERNET_PREFIX = "eth"
        val CELLULAR_PREFIXES = listOf("rmnet", "ccmni", "pdp", "wwan", "clat")
    }
}
