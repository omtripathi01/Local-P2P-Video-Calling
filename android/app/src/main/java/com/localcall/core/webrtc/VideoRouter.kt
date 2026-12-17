package com.localcall.core.webrtc

import com.localcall.core.common.CallThread
import com.localcall.core.common.Logger
import com.localcall.core.common.safely
import org.webrtc.VideoSink
import org.webrtc.VideoTrack

/** The two videos of a call. */
enum class VideoStream {
    /** This phone's camera. */
    LOCAL,

    /** The other phone's camera. */
    REMOTE,
}

/**
 * Connects video tracks to the views that draw them.
 *
 * Tracks and views have different lifetimes. A view can appear before its track exists
 * (the screen opens while the call is still connecting) and a track can exist with no
 * view (the screen is not mounted). Each side registers here and the router joins them
 * as soon as both are present.
 *
 * Views live on the UI thread and tracks on the call thread. [attach] and [detach] may
 * be called from any thread: they hand the work to the call thread, so the maps below
 * are only ever touched there and need no lock.
 */
class VideoRouter(
    private val callThread: CallThread,
    private val logger: Logger,
) {

    private val tracks = mutableMapOf<VideoStream, VideoTrack>()
    private val sinks = mutableMapOf<VideoStream, MutableSet<VideoSink>>()

    /** A view starts drawing [stream]. */
    fun attach(stream: VideoStream, sink: VideoSink) {
        callThread.post {
            if (sinksOf(stream).add(sink)) {
                tracks[stream]?.addSink(sink)
            }
        }
    }

    /** A view stops drawing [stream]. */
    fun detach(stream: VideoStream, sink: VideoSink) {
        callThread.post {
            if (sinksOf(stream).remove(sink)) {
                tracks[stream]?.let { track -> safely(logger, "remove video sink") { track.removeSink(sink) } }
            }
        }
    }

    /**
     * Sets the track of [stream]. Null removes it.
     *
     * A track must be removed here before it is disposed: a disposed track fails on
     * every call, including the one that removes a view from it.
     */
    fun setTrack(stream: VideoStream, track: VideoTrack?) {
        callThread.checkOnThread()
        val views = sinksOf(stream)
        tracks.remove(stream)?.let { old ->
            views.forEach { sink -> safely(logger, "remove video sink") { old.removeSink(sink) } }
        }
        if (track != null) {
            tracks[stream] = track
            views.forEach { sink -> track.addSink(sink) }
        }
    }

    private fun sinksOf(stream: VideoStream): MutableSet<VideoSink> = sinks.getOrPut(stream) { mutableSetOf() }
}
