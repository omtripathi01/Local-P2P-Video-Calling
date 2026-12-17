package com.localcall.core.discovery

import com.localcall.core.common.ErrorCode
import com.localcall.core.common.Revisioned

/** One Host that was found on the local network, with everything a Client needs to join it. */
data class DiscoveredHost(
    /** The name the Host advertises. Unique on the network, so it identifies the entry. */
    val name: String,
    val roomId: String,
    val address: String,
    val port: Int,
)

/**
 * What the search for Hosts has found so far.
 *
 * It is immutable and always sent whole, like the connection and call snapshots.
 */
data class DiscoverySnapshot(
    override val revision: Long,
    /** True while this phone is searching. */
    val searching: Boolean,
    val hosts: List<DiscoveredHost>,
    /** Set when the search could not start. */
    val error: ErrorCode?,
) : Revisioned<DiscoverySnapshot> {

    override fun withRevision(revision: Long): DiscoverySnapshot = copy(revision = revision)

    companion object {
        val INITIAL = DiscoverySnapshot(
            revision = 0,
            searching = false,
            hosts = emptyList(),
            error = null,
        )
    }
}
