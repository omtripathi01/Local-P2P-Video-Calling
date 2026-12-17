package com.localcall.core.discovery

import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.os.Build
import com.localcall.core.common.CallThread
import com.localcall.core.common.Config
import com.localcall.core.common.Logger
import com.localcall.core.common.Releasable
import com.localcall.core.common.safely
import java.net.Inet4Address
import java.net.InetAddress
import kotlinx.coroutines.Job

/** What a [HostBrowser] reports. Always called on the call thread. */
internal interface HostBrowserEvents {
    /** The complete list of Hosts that are known now. */
    fun onHostsChanged(hosts: List<DiscoveredHost>)

    /** The search could not start. The browser has stopped. */
    fun onBrowseFailed(errorCode: Int)
}

/**
 * One search for Hosts on the local network (Client side).
 *
 * NSD works in two steps. "Discover" reports the names of services of our type.
 * "Resolve" turns one name into an address, a port and the text attributes. Only a
 * resolved service is useful, so every found name goes through the resolve queue.
 *
 * Android before version 14 resolves one service at a time and fails a second
 * request that overlaps. The queue therefore resolves strictly one after the other,
 * and tries a failed one again a few times.
 *
 * A Host that disappears without a goodbye can stay in the list until the system
 * notices. That is accepted: a connect attempt to it fails and tells the user.
 *
 * One instance is one search: create, [start], [release]. Used on the call thread only.
 */
internal class HostBrowser(
    private val nsdManager: NsdManager,
    private val callThread: CallThread,
    private val logger: Logger,
    private val events: HostBrowserEvents,
    /** The name under which this phone advertises its own room, if it does. */
    private val ownServiceName: () -> String?,
) : Releasable {

    private class ResolveTask(val name: String, val info: NsdServiceInfo, val attemptsLeft: Int)

    private var released = false
    private var discovering = false

    /** Names that were found and not lost since. A result for any other name is dropped. */
    private val present = mutableSetOf<String>()
    private val hosts = mutableMapOf<String, DiscoveredHost>()
    private val queue = ArrayDeque<ResolveTask>()
    private var resolving = false
    private var retryTimer: Job? = null

    private val discoveryListener = object : NsdManager.DiscoveryListener {
        override fun onServiceFound(serviceInfo: NsdServiceInfo?) {
            val info = serviceInfo ?: return
            onCallThread { handleFound(info) }
        }

        override fun onServiceLost(serviceInfo: NsdServiceInfo?) {
            val name = serviceInfo?.serviceName ?: return
            onCallThread { handleLost(name) }
        }

        override fun onStartDiscoveryFailed(serviceType: String?, errorCode: Int) =
            onCallThread {
                // NSD has already dropped the listener. Stopping it would throw.
                discovering = false
                events.onBrowseFailed(errorCode)
            }

        override fun onDiscoveryStarted(serviceType: String?) = onCallThread { logger.info("Search started") }

        override fun onDiscoveryStopped(serviceType: String?) = Unit

        override fun onStopDiscoveryFailed(serviceType: String?, errorCode: Int) = Unit
    }

    fun start() {
        try {
            nsdManager.discoverServices(Config.NSD_SERVICE_TYPE, NsdManager.PROTOCOL_DNS_SD, discoveryListener)
            discovering = true
        } catch (error: Exception) {
            // A boundary: a refusal from the system service becomes a reported failure.
            logger.warn("The search could not start", error)
            events.onBrowseFailed(NsdManager.FAILURE_INTERNAL_ERROR)
        }
    }

    override fun release() {
        if (released) {
            return
        }
        released = true
        retryTimer?.cancel()
        retryTimer = null
        queue.clear()
        if (discovering) {
            discovering = false
            safely(logger, "stop the search") { nsdManager.stopServiceDiscovery(discoveryListener) }
        }
        logger.info("Search stopped")
    }

    private fun handleFound(info: NsdServiceInfo) {
        val name = info.serviceName ?: return
        if (name == ownServiceName()) {
            return
        }
        present.add(name)
        // A name that is found again may have a new address or port: resolve it again.
        if (queue.none { it.name == name }) {
            queue.addLast(ResolveTask(name, info, Config.NSD_RESOLVE_ATTEMPTS))
        }
        resolveNext()
    }

    private fun handleLost(name: String) {
        present.remove(name)
        queue.removeAll { it.name == name }
        if (hosts.remove(name) != null) {
            publish()
        }
    }

    private fun resolveNext() {
        if (resolving || retryTimer != null) {
            return
        }
        val task = queue.removeFirstOrNull() ?: return
        resolving = true
        try {
            // The replacement API only exists from Android 14.
            @Suppress("DEPRECATION")
            nsdManager.resolveService(task.info, resolveListener(task))
        } catch (error: Exception) {
            logger.warn("Resolve request refused for ${task.name}", error)
            handleResolveFailed(task, NsdManager.FAILURE_INTERNAL_ERROR)
        }
    }

    /** A listener per request: NSD throws when a listener that is still in use is passed again. */
    private fun resolveListener(task: ResolveTask) = object : NsdManager.ResolveListener {
        override fun onServiceResolved(serviceInfo: NsdServiceInfo?) =
            onCallThread { handleResolved(task, serviceInfo) }

        override fun onResolveFailed(serviceInfo: NsdServiceInfo?, errorCode: Int) =
            onCallThread { handleResolveFailed(task, errorCode) }
    }

    private fun handleResolved(task: ResolveTask, info: NsdServiceInfo?) {
        resolving = false
        val host = info?.let { toHost(task.name, it) }
        when {
            task.name !in present -> logger.debug("Dropped the result for ${task.name}: it is gone")
            host == null -> logger.warn("Ignored ${task.name}: no usable address or room")
            else -> {
                hosts[task.name] = host
                publish()
            }
        }
        resolveNext()
    }

    private fun handleResolveFailed(task: ResolveTask, errorCode: Int) {
        resolving = false
        val attemptsLeft = task.attemptsLeft - 1
        if (attemptsLeft > 0 && task.name in present) {
            logger.debug("Resolve failed for ${task.name} (NSD error $errorCode), trying again")
            queue.addLast(ResolveTask(task.name, task.info, attemptsLeft))
            retryTimer = callThread.postDelayed(Config.NSD_RESOLVE_RETRY_DELAY_MS) {
                retryTimer = null
                if (!released) {
                    resolveNext()
                }
            }
        } else {
            logger.warn("Gave up resolving ${task.name} (NSD error $errorCode)")
            resolveNext()
        }
    }

    private fun toHost(name: String, info: NsdServiceInfo): DiscoveredHost? {
        val address = addressOf(info) ?: return null
        val roomId = roomOf(name, info) ?: return null
        val port = info.port
        return if (port > 0) DiscoveredHost(name, roomId, address, port) else null
    }

    /** The rest of the app works with IPv4 addresses, so only those are used. */
    private fun addressOf(info: NsdServiceInfo): String? {
        val addresses: List<InetAddress> = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            info.hostAddresses
        } else {
            // The replacement API only exists from Android 14.
            @Suppress("DEPRECATION")
            val single: InetAddress? = info.host
            listOfNotNull(single)
        }
        return addresses.firstOrNull { it is Inet4Address }?.hostAddress
    }

    private fun roomOf(name: String, info: NsdServiceInfo): String? {
        val bytes: ByteArray? = info.attributes?.get(ServiceNaming.ROOM_ATTRIBUTE)
        val fromAttribute = bytes?.toString(Charsets.UTF_8)?.takeIf { it.isNotEmpty() }
        return fromAttribute ?: ServiceNaming.roomOf(name)
    }

    private fun publish() {
        // The own room can be found before its advertised name is confirmed, so it is filtered here too.
        val own = ownServiceName()
        events.onHostsChanged(hosts.values.filter { it.name != own }.sortedBy { it.name })
    }

    private fun onCallThread(task: () -> Unit) {
        callThread.post {
            if (!released) {
                task()
            }
        }
    }
}
