package com.localcall.core.webrtc

/** Creates the WebRTC implementation of [MediaSession]. */
class WebRtcMediaSessionFactory(private val dependencies: MediaDependencies) : MediaSessionFactory {
    override fun create(events: MediaSessionEvents): MediaSession = WebRtcMediaSession(dependencies, events)
}
