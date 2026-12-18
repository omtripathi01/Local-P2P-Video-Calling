package com.localcall.core.discovery

import android.content.Context
import android.net.nsd.NsdManager
import com.localcall.core.common.CallThread
import com.localcall.core.common.ErrorCode
import com.localcall.core.common.LogArea
import com.localcall.core.common.LoggerFactory
import com.localcall.core.common.Releasable
import com.localcall.core.common.SnapshotStore
import com.localcall.core.connection.ConnectionListener
import com.localcall.core.connection.ConnectionManager
import com.localcall.core.connection.ConnectionRole
import com.localcall.core.connection.ConnectionSnapshot
import com.localcall.core.connection.ConnectionStatus

typealias DiscoveryListener = (DiscoverySnapshot) -> Unit

/**
 * Lets a Client find Hosts on the local network, so nobody has to type an address.
 *
 * It has two halves that never run for the same purpose:
 * - Host side: while this phone hosts a room, the room is advertised. This follows
 *   the connection state by itself and needs no command.
 * - Client side: [startBrowsing] and [stopBrowsing] run a search, and what it finds
 *   is published as a [DiscoverySnapshot].
 *
 * It is the single writer of the discovery state. Discovery is a convenience: a
 * failure here never affects hosting, joining or a call, and the address can always
 * be entered by hand.
 *
 * Every method must be called on the call thread.
 */
class DiscoveryManager(
    context: Context,
    private val callThread: CallThread,
    private val connection: ConnectionManager,
    loggerFactory: LoggerFactory,
) : Releasable {

    private val logger = loggerFactory.create(LogArea.DISCOVERY)
    private val nsdManager = context.applicationContext.getSystemService(Context.NSD_SERVICE) as NsdManager
    private val multicast = MulticastGate(context, logger)
    private val store = SnapshotStore(DiscoverySnapshot.INITIAL)
    private val beacon = LanBeacon(logger)
    private var browser: HostBrowser? = null
    private var probe: LanProbe? = null

    /** What each of the two searches has found. The list on screen is both together. */
    private var foundByNsd: List<DiscoveredHost> = emptyList()
    private var foundDirectly: List<DiscoveredHost> = emptyList()
    private var released = false
    private var answeredRoom: String? = null

    private val advertiserEvents = object : ServiceAdvertiserEvents {
        override fun onAdvertised(serviceName: String) {
            logger.info("Room visible on the network as \"$serviceName\"")
        }

        override fun onAdvertiseFailed(errorCode: Int) {
            // Not shown to the user: the Host screen shows the address for typing in any case.
            logger.warn("The room is not visible on the network (NSD error $errorCode)")
        }
    }

    private val browserEvents = object : HostBrowserEvents {
        override fun onHostsChanged(hosts: List<DiscoveredHost>) {
            foundByNsd = hosts
            publishHosts()
        }

        override fun onBrowseFailed(errorCode: Int) {
            logger.warn("The search failed (NSD error $errorCode)")
            browser?.release()
            browser = null
            multicast.done(MulticastGate.SEARCH)
            foundByNsd = emptyList()
            // The direct search may still run. Only when it does not is the failure shown.
            if (probe == null) {
                update { it.copy(searching = false, hosts = emptyList(), error = ErrorCode.UNKNOWN) }
            } else {
                publishHosts()
            }
        }
    }

    private val advertiser = ServiceAdvertiser(nsdManager, callThread, logger, advertiserEvents)

    private val connectionListener: ConnectionListener = { snapshot -> followConnection(snapshot) }

    val snapshot: DiscoverySnapshot
        get() = store.snapshot

    init {
        callThread.post {
            if (!released) {
                connection.addListener(connectionListener)
                // Hosting may already run when this object is created.
                followConnection(connection.snapshot)
            }
        }
    }

    fun addListener(listener: DiscoveryListener) = store.addListener(listener)

    fun removeListener(listener: DiscoveryListener) = store.removeListener(listener)

    /** Starts the search for Hosts. Safe to call while a search runs. */
    fun startBrowsing() {
        callThread.checkOnThread()
        if (released || browser != null) {
            return
        }
        val next = HostBrowser(nsdManager, callThread, logger, browserEvents) { advertiser.advertisedName }
        browser = next
        multicast.need(MulticastGate.SEARCH)
        update { it.copy(searching = true, hosts = emptyList(), error = null) }
        probe = LanProbe(callThread, logger) { found ->
            foundDirectly = found
            publishHosts()
        }.also { it.start() }
        next.start()
    }

    /** Stops the search and empties the list. Safe to call when no search runs. */
    fun stopBrowsing() {
        callThread.checkOnThread()
        browser?.release()
        browser = null
        stopProbe()
        multicast.done(MulticastGate.SEARCH)
        update { it.copy(searching = false, hosts = emptyList(), error = null) }
    }

    override fun release() {
        released = true
        connection.removeListener(connectionListener)
        browser?.release()
        browser = null
        advertiser.release()
        beacon.stop()
        stopProbe()
        multicast.close()
    }

    /** The room is advertised exactly while this phone hosts it. */
    private fun followConnection(connection: ConnectionSnapshot) {
        val roomId = connection.roomId
        val port = connection.port
        val hosting = connection.role == ConnectionRole.HOST && connection.status in ADVERTISED_STATUSES
        if (hosting && roomId != null && port != null) {
            multicast.need(MulticastGate.ADVERTISE)
            advertiser.advertise(roomId, port)
            if (answeredRoom != roomId) {
                answeredRoom = roomId
                beacon.start(roomId, port)
            }
        } else {
            advertiser.stop()
            answeredRoom = null
            beacon.stop()
            multicast.done(MulticastGate.ADVERTISE)
        }
    }

    private fun stopProbe() {
        probe?.release()
        probe = null
        foundByNsd = emptyList()
        foundDirectly = emptyList()
    }

    /** One entry per room. NSD comes first: its entry carries the name the Host chose. */
    private fun publishHosts() {
        val hosts = (foundByNsd + foundDirectly).distinctBy { it.roomId }.sortedBy { it.name }
        update { it.copy(hosts = hosts) }
    }

    /** Publishes only a real change, so listeners are not woken for nothing. */
    private fun update(change: (DiscoverySnapshot) -> DiscoverySnapshot) {
        val current = store.snapshot
        val next = change(current)
        if (next != current) {
            store.publish(next)
        }
    }

    private companion object {
        val ADVERTISED_STATUSES = setOf(
            ConnectionStatus.LISTENING,
            ConnectionStatus.CONNECTED,
            ConnectionStatus.RECONNECTING,
        )
    }
}
