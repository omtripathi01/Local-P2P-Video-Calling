package com.localcall.di

import android.app.Application
import android.content.Context
import android.content.pm.ApplicationInfo
import com.localcall.core.audio.AudioRouter
import com.localcall.core.audio.IncomingCallAlert
import com.localcall.core.call.CallDependencies
import com.localcall.core.call.CallManager
import com.localcall.core.call.MediaPermissionChecker
import com.localcall.core.chat.ChatManager
import com.localcall.core.common.CallThread
import com.localcall.core.common.LogArea
import com.localcall.core.common.LoggerFactory
import com.localcall.core.connection.ConnectionManager
import com.localcall.core.connection.HostTargetParser
import com.localcall.core.connection.LocalAddressResolver
import com.localcall.core.connection.LocalNetworkBinder
import com.localcall.core.connection.RoomIdPolicy
import com.localcall.core.discovery.DiscoveryManager
import com.localcall.core.lifecycle.AppVisibilityMonitor
import com.localcall.core.signaling.SignalingCodec
import com.localcall.core.webrtc.MediaDependencies
import com.localcall.core.webrtc.VideoRouter
import com.localcall.core.webrtc.WebRtcEngine
import com.localcall.core.webrtc.WebRtcMediaSessionFactory
import com.localcall.service.MessageNotifier
import com.localcall.service.NotificationChannels
import com.localcall.service.SessionIntents
import com.localcall.service.SessionNotifications
import com.localcall.service.SessionServiceController

/**
 * The composition root of the native side.
 *
 * It builds the core objects once and keeps them for the life of the process, so call
 * state outlives any screen and any reload of the JavaScript runtime. It is the only
 * place where core objects are constructed: every class receives what it needs through
 * its constructor.
 */
class AppContainer(context: Context) {

    private val appContext: Context = context.applicationContext

    val loggerFactory: LoggerFactory = LoggerFactory(debugEnabled = appContext.isDebuggable())

    val callThread: CallThread = CallThread(loggerFactory)

    private val roomIdPolicy = RoomIdPolicy()

    val hostTargetParser: HostTargetParser = HostTargetParser(roomIdPolicy)

    val connectionManager: ConnectionManager = ConnectionManager(
        callThread = callThread,
        codec = SignalingCodec(),
        addressResolver = LocalAddressResolver(loggerFactory.create(LogArea.CONNECTION)),
        roomIdPolicy = roomIdPolicy,
        networkBinder = LocalNetworkBinder(appContext, loggerFactory.create(LogArea.CONNECTION)),
        loggerFactory = loggerFactory,
    )

    /** Advertises the room while this phone hosts, and searches for rooms when asked. */
    val discoveryManager: DiscoveryManager = DiscoveryManager(appContext, callThread, connectionManager, loggerFactory)

    /** Joins video tracks to the views that draw them. Shared by the call and the views. */
    val videoRouter: VideoRouter = VideoRouter(callThread, loggerFactory.create(LogArea.WEBRTC))

    /**
     * Created on first use: it loads the WebRTC native library, which the app does not
     * need until there is a call or a video view.
     */
    private val lazyWebRtcEngine: Lazy<WebRtcEngine> = lazy {
        WebRtcEngine(appContext, loggerFactory.create(LogArea.WEBRTC))
    }

    val webRtcEngine: WebRtcEngine
        get() = lazyWebRtcEngine.value

    val callManager: CallManager = CallManager(
        CallDependencies(
            callThread = callThread,
            channel = connectionManager,
            mediaFactory = WebRtcMediaSessionFactory(
                MediaDependencies(appContext, lazyWebRtcEngine, videoRouter, callThread, loggerFactory),
            ),
            audioRouter = AudioRouter(appContext, callThread, loggerFactory.create(LogArea.AUDIO)),
            permissions = MediaPermissionChecker(appContext),
            loggerFactory = loggerFactory,
        ),
    )

    /** The text chat of the room. It uses the same link as the call. */
    val chatManager: ChatManager = ChatManager(callThread, connectionManager, loggerFactory)

    /** Knows whether the app is on screen. The call, the service and the chat notifier ask it. */
    val appVisibility: AppVisibilityMonitor = AppVisibilityMonitor()

    private val notificationChannels = NotificationChannels(appContext)

    private val sessionIntents = SessionIntents(appContext)

    /** Builds every notification of a session. The foreground service reads it from here. */
    val sessionNotifications: SessionNotifications =
        SessionNotifications(appContext, notificationChannels, sessionIntents)

    private val incomingCallAlert = IncomingCallAlert(appContext, loggerFactory.create(LogArea.AUDIO))

    init {
        // Tells the call when the app leaves the screen and when it returns.
        appVisibility.addListener { visible ->
            callThread.post { callManager.onAppVisibilityChanged(visible) }
        }
        appVisibility.register(appContext as Application)

        // Runs the foreground service while a room is open or a call exists, and rings
        // for an incoming call. It registers itself as a listener, which keeps it alive.
        SessionServiceController(
            appContext,
            callThread,
            connectionManager,
            callManager,
            appVisibility,
            incomingCallAlert,
            loggerFactory.create(LogArea.SERVICE),
        )

        // Shows a notification for a chat message that arrives while the app is not on screen.
        MessageNotifier(
            appContext,
            callThread,
            chatManager,
            appVisibility,
            notificationChannels,
            sessionIntents,
            loggerFactory.create(LogArea.SERVICE),
        )
    }
}

private fun Context.isDebuggable(): Boolean =
    (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE) != 0
