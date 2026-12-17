package com.localcall.core.discovery

import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import com.localcall.core.common.CallThread
import com.localcall.core.common.Config
import com.localcall.core.common.Logger
import com.localcall.core.common.Releasable
import com.localcall.core.common.safely

/** What a [ServiceAdvertiser] reports. Always called on the call thread. */
internal interface ServiceAdvertiserEvents {
    /** The room is visible on the network under [serviceName]. */
    fun onAdvertised(serviceName: String)

    fun onAdvertiseFailed(errorCode: Int)
}

/**
 * Makes the room of this phone visible on the local network (Host side).
 *
 * Android's Network Service Discovery (NSD) announces a named service with a type and
 * a port. A Client that searches for the same type finds it and does not need to be
 * told the address.
 *
 * Registering and unregistering are asynchronous, and NSD throws when a listener is
 * used twice or unregistered without being registered. So every registration gets a
 * listener object of its own, and only the current one is ever unregistered.
 *
 * Used on the call thread only.
 */
internal class ServiceAdvertiser(
    private val nsdManager: NsdManager,
    private val callThread: CallThread,
    private val logger: Logger,
    private val events: ServiceAdvertiserEvents,
) : Releasable {

    private var current: Registration? = null

    /**
     * The name the network confirmed for this phone's room. Null while nothing is
     * advertised, or while the confirmation has not arrived yet.
     */
    var advertisedName: String? = null
        private set

    /** Advertises the room. A call with the values that are already advertised does nothing. */
    fun advertise(roomId: String, port: Int) {
        val active = current
        if (active != null && active.roomId == roomId && active.port == port) {
            return
        }
        stop()
        val info = NsdServiceInfo()
        info.serviceName = ServiceNaming.nameOf(roomId)
        info.serviceType = Config.NSD_SERVICE_TYPE
        info.port = port
        info.setAttribute(ServiceNaming.ROOM_ATTRIBUTE, roomId)

        val registration = Registration(roomId, port)
        try {
            nsdManager.registerService(info, NsdManager.PROTOCOL_DNS_SD, registration)
            current = registration
            logger.info("Advertising room $roomId on port $port")
        } catch (error: Exception) {
            // A boundary: a refusal from the system service must not stop hosting.
            logger.warn("The room could not be advertised", error)
            events.onAdvertiseFailed(NsdManager.FAILURE_INTERNAL_ERROR)
        }
    }

    /** Stops advertising. Safe to call when nothing is advertised. */
    fun stop() {
        val active = current ?: return
        current = null
        advertisedName = null
        safely(logger, "unregister the advertised room") { nsdManager.unregisterService(active) }
        logger.info("Stopped advertising room ${active.roomId}")
    }

    override fun release() = stop()

    /**
     * One registration with NSD. It is its own listener, so a callback always knows
     * which registration it belongs to.
     *
     * NSD calls back on its own thread. Each callback only hands its work to the call
     * thread, and the work is dropped when this registration is no longer the current one.
     */
    private inner class Registration(
        val roomId: String,
        val port: Int,
    ) : NsdManager.RegistrationListener {

        override fun onServiceRegistered(serviceInfo: NsdServiceInfo?) {
            // The network may have changed the name to keep it unique.
            val name = serviceInfo?.serviceName ?: ServiceNaming.nameOf(roomId)
            whileCurrent {
                advertisedName = name
                events.onAdvertised(name)
            }
        }

        override fun onRegistrationFailed(serviceInfo: NsdServiceInfo?, errorCode: Int) =
            whileCurrent {
                // NSD has already dropped the listener. Unregistering it would throw.
                current = null
                advertisedName = null
                events.onAdvertiseFailed(errorCode)
            }

        override fun onServiceUnregistered(serviceInfo: NsdServiceInfo?) = Unit

        override fun onUnregistrationFailed(serviceInfo: NsdServiceInfo?, errorCode: Int) {
            callThread.post { logger.warn("The room could not be unregistered (NSD error $errorCode)") }
        }

        private fun whileCurrent(task: () -> Unit) {
            callThread.post {
                if (current === this) {
                    task()
                }
            }
        }
    }
}
