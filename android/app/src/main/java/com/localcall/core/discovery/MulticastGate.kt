package com.localcall.core.discovery

import android.content.Context
import android.net.wifi.WifiManager
import com.localcall.core.common.Logger
import com.localcall.core.common.safely

/**
 * Keeps multicast packets coming in over Wi-Fi while discovery needs them.
 *
 * To save power, many phones drop multicast packets that arrive over Wi-Fi unless
 * an app holds a multicast lock. Discovery is built on such packets: without the
 * lock a Host may never hear the question of a searching Client, and a Client may
 * never hear the answer. Then the list of Hosts stays empty on a network on which
 * everything else works.
 *
 * The lock is held exactly while there is a reason: a search runs, or a room is
 * advertised. Each reason has a name, so asking twice for the same reason, or
 * giving up a reason that was never asked for, changes nothing.
 *
 * Used on the call thread only.
 */
internal class MulticastGate(context: Context, private val logger: Logger) {

    private val lock: WifiManager.MulticastLock? =
        (context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager)
            ?.createMulticastLock(LOCK_TAG)
            ?.apply { setReferenceCounted(false) }

    private val reasons = mutableSetOf<String>()

    fun need(reason: String) {
        if (reasons.add(reason) && reasons.size == 1) {
            safely(logger, "take the multicast lock") { lock?.acquire() }
            logger.info("Multicast over Wi-Fi is kept open")
        }
    }

    fun done(reason: String) {
        if (reasons.remove(reason) && reasons.isEmpty()) {
            release()
        }
    }

    fun close() {
        if (reasons.isNotEmpty()) {
            reasons.clear()
            release()
        }
    }

    private fun release() {
        safely(logger, "give back the multicast lock") {
            if (lock?.isHeld == true) {
                lock.release()
            }
        }
        logger.info("Multicast over Wi-Fi is no longer kept open")
    }

    companion object {
        const val SEARCH = "search"
        const val ADVERTISE = "advertise"
        private const val LOCK_TAG = "LocalCall:discovery"
    }
}
