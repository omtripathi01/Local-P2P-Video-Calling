package com.localcall.core.webrtc

import android.content.Context
import com.localcall.core.common.Logger
import org.webrtc.DefaultVideoDecoderFactory
import org.webrtc.DefaultVideoEncoderFactory
import org.webrtc.EglBase
import org.webrtc.PeerConnectionFactory
import org.webrtc.audio.JavaAudioDeviceModule

/**
 * The parts of WebRTC that are created once and shared by every call: the native
 * library, the graphics context and the factory that builds everything else.
 *
 * Creating it loads a large native library and starts several threads, so the
 * application container creates it on first use and keeps it for the life of the
 * process. Everything a single call uses (camera, tracks, connection) is created per
 * call and released when that call ends.
 */
class WebRtcEngine(context: Context, logger: Logger) {

    private val eglBase: EglBase

    val factory: PeerConnectionFactory

    /** The graphics context that capture, codecs and video views share. */
    val eglContext: EglBase.Context
        get() = eglBase.eglBaseContext

    init {
        val appContext = context.applicationContext
        PeerConnectionFactory.initialize(
            PeerConnectionFactory.InitializationOptions.builder(appContext).createInitializationOptions(),
        )
        eglBase = EglBase.create()
        val audioModule = JavaAudioDeviceModule.builder(appContext)
            .setUseHardwareAcousticEchoCanceler(true)
            .setUseHardwareNoiseSuppressor(true)
            .createAudioDeviceModule()
        factory = PeerConnectionFactory.builder()
            .setOptions(factoryOptions())
            .setAudioDeviceModule(audioModule)
            .setVideoEncoderFactory(DefaultVideoEncoderFactory(eglBase.eglBaseContext, true, true))
            .setVideoDecoderFactory(DefaultVideoDecoderFactory(eglBase.eglBaseContext))
            .createPeerConnectionFactory()
        // The factory keeps its own reference to the audio module.
        audioModule.release()
        logger.info("WebRTC engine created")
    }

    private fun factoryOptions(): PeerConnectionFactory.Options =
        PeerConnectionFactory.Options().apply {
            // The network monitor only knows networks that Android reports as connected.
            // A phone that runs a hotspot does not report the hotspot interface, so its
            // address would never be offered and the call could not connect. Without the
            // monitor, WebRTC reads the interface list from the operating system itself.
            disableNetworkMonitor = true
            // The phone's address for talking to itself is of no use to the other phone.
            networkIgnoreMask = PeerConnectionFactory.Options.ADAPTER_TYPE_LOOPBACK
        }
}
