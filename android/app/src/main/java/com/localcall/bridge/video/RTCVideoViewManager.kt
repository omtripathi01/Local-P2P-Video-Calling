package com.localcall.bridge.video

import com.facebook.react.module.annotations.ReactModule
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.ViewManagerDelegate
import com.facebook.react.uimanager.annotations.ReactProp
import com.facebook.react.viewmanagers.RTCVideoViewManagerDelegate
import com.facebook.react.viewmanagers.RTCVideoViewManagerInterface
import com.localcall.core.webrtc.VideoStream
import com.localcall.di.AppContainer

/**
 * Tells React Native how to create the `RTCVideoView` component and how to apply its
 * props.
 *
 * The interface and the delegate are generated from `RTCVideoViewNativeComponent.ts`.
 * A prop that exists on one side only fails the build.
 */
@ReactModule(name = RTCVideoViewManager.NAME)
internal class RTCVideoViewManager(private val container: AppContainer) :
    SimpleViewManager<RtcVideoLayout>(),
    RTCVideoViewManagerInterface<RtcVideoLayout> {

    private val delegate: ViewManagerDelegate<RtcVideoLayout> = RTCVideoViewManagerDelegate(this)

    override fun getDelegate(): ViewManagerDelegate<RtcVideoLayout> = delegate

    override fun getName(): String = NAME

    override fun createViewInstance(context: ThemedReactContext): RtcVideoLayout =
        RtcVideoLayout(context, container.videoRouter) { container.webRtcEngine.eglContext }

    @ReactProp(name = "streamType")
    override fun setStreamType(view: RtcVideoLayout, value: String?) {
        view.setStream(if (value == STREAM_LOCAL) VideoStream.LOCAL else VideoStream.REMOTE)
    }

    @ReactProp(name = "mirror")
    override fun setMirror(view: RtcVideoLayout, value: Boolean) {
        view.setMirror(value)
    }

    @ReactProp(name = "objectFit")
    override fun setObjectFit(view: RtcVideoLayout, value: String?) {
        view.setCover(value != FIT_CONTAIN)
    }

    @ReactProp(name = "overlay")
    override fun setOverlay(view: RtcVideoLayout, value: Boolean) {
        view.setOverlay(value)
    }

    companion object {
        const val NAME = "RTCVideoView"
        private const val STREAM_LOCAL = "local"
        private const val FIT_CONTAIN = "contain"
    }
}
