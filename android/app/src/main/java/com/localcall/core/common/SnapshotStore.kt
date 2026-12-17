package com.localcall.core.common

/** A state object that carries its own revision number. */
interface Revisioned<T> {
    /** Grows by one with every change. A lower number is an older state. */
    val revision: Long

    fun withRevision(revision: Long): T
}

/**
 * Holds the current snapshot of one piece of state and tells listeners about every change.
 *
 * It sets the revision itself, so no caller can forget it. The JavaScript side has the
 * matching piece (`createSnapshotStore`), which drops a snapshot older than the one it holds.
 *
 * Used on the call thread only.
 */
class SnapshotStore<T : Revisioned<T>>(initial: T) {

    var snapshot: T = initial
        private set

    private val listeners = mutableSetOf<(T) -> Unit>()

    fun addListener(listener: (T) -> Unit) {
        listeners.add(listener)
    }

    fun removeListener(listener: (T) -> Unit) {
        listeners.remove(listener)
    }

    /** Makes [next] the current state and returns it with its new revision. */
    fun publish(next: T): T {
        val stamped = next.withRevision(snapshot.revision + 1)
        snapshot = stamped
        // Copy: a listener may remove itself while it is being called.
        listeners.toList().forEach { it(stamped) }
        return stamped
    }
}
