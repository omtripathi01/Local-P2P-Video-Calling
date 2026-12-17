package com.localcall.core.connection

import android.content.Context
import android.net.ConnectivityManager
import android.net.LinkAddress
import android.net.Network
import android.net.NetworkCapabilities
import com.localcall.core.common.Logger
import com.localcall.core.common.safely
import java.net.InetAddress

/**
 * Makes this app's traffic use the local network that the other phone is on.
 *
 * Android sends the traffic of an app through its "default" network. When Wi-Fi has
 * no internet access (a hotspot without mobile data, a router that is not plugged in)
 * and mobile data is on, the default network is the mobile one, and packets for the
 * other phone would leave through it and be lost. Binding the process to the Wi-Fi
 * network sends every socket of the app, including the ones WebRTC opens, through
 * Wi-Fi.
 *
 * Only Wi-Fi and Ethernet networks are candidates. A mobile network never leads to
 * a phone in the same room, and a process bound to one that Android has put aside
 * cannot open any socket.
 *
 * A phone that runs a hotspot has no Android network for the hotspot side. Nothing is
 * bound then, and Android's own routing for hotspot clients applies.
 *
 * Used on the call thread only.
 */
class LocalNetworkBinder(context: Context, private val logger: Logger) {

    private val connectivity = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    private var bound = false

    /** Binds to the local network whose address range contains [address]. Unbinds when there is none. */
    fun bindToNetworkOf(address: String) {
        safely(logger, "bind to the local network") {
            val network = findNetworkOf(InetAddress.getByName(address))
            bound = network != null && connectivity.bindProcessToNetwork(network)
            if (bound) {
                logger.info("Traffic bound to the network of $address")
            } else {
                // A binding left over from an earlier network would block every new socket.
                connectivity.bindProcessToNetwork(null)
                logger.info("No local network to bind for $address")
            }
        }
    }

    fun unbind() {
        if (!bound) {
            return
        }
        bound = false
        safely(logger, "unbind from the local network") { connectivity.bindProcessToNetwork(null) }
    }

    private fun findNetworkOf(target: InetAddress): Network? {
        // The replacement API is a callback that answers later. The answer is needed now.
        @Suppress("DEPRECATION")
        val networks = connectivity.allNetworks
        return networks.firstOrNull { network ->
            isLocal(network) &&
                connectivity.getLinkProperties(network)?.linkAddresses.orEmpty().any { it.covers(target) }
        }
    }

    private fun isLocal(network: Network): Boolean {
        val capabilities = connectivity.getNetworkCapabilities(network) ?: return false
        return LOCAL_TRANSPORTS.any(capabilities::hasTransport)
    }

    private companion object {
        val LOCAL_TRANSPORTS = listOf(NetworkCapabilities.TRANSPORT_WIFI, NetworkCapabilities.TRANSPORT_ETHERNET)
    }
}

/** True when [target] lies in the address range of this interface address. */
private fun LinkAddress.covers(target: InetAddress): Boolean {
    val own = address.address
    val other = target.address
    if (own.size != other.size) {
        return false
    }
    val fullBytes = prefixLength / BITS_PER_BYTE
    val restBits = prefixLength % BITS_PER_BYTE
    if ((0 until fullBytes).any { own[it] != other[it] }) {
        return false
    }
    if (restBits == 0) {
        return true
    }
    val mask = (BYTE_MASK shl (BITS_PER_BYTE - restBits)) and BYTE_MASK
    return (own[fullBytes].toInt() and mask) == (other[fullBytes].toInt() and mask)
}

private const val BITS_PER_BYTE = 8
private const val BYTE_MASK = 0xFF
