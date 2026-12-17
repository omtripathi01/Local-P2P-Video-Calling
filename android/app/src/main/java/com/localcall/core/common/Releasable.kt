package com.localcall.core.common

/** Implemented by every class that holds a resource which must be given back. */
interface Releasable {
    /**
     * Frees the resource.
     *
     * It is safe to call more than once, and it never throws: cleanup can be triggered
     * from several directions at the same time, and one failing step must not leave
     * other resources held.
     */
    fun release()
}
