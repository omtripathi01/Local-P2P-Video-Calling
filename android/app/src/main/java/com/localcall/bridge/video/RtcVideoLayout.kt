package com.localcall.bridge.video

import android.content.Context
import android.widget.FrameLayout
import com.localcall.core.webrtc.VideoRouter
import com.localcall.core.webrtc.VideoStream
import org.webrtc.EglBase
import org.webrtc.RendererCommon
import org.webrtc.SurfaceViewRenderer

/**
 * The Android view behind the `RTCVideoView` component. It draws one video stream.
 *
 * The drawing is done by WebRTC's [SurfaceViewRenderer]. This class adds what the
 * renderer does not know: which stream it shows, and when to start and stop. It starts
 * when the view enters the window and stops when it leaves, so a view that is not on
 * screen holds no graphics resources and receives no frames.
 */
internal class RtcVideoLayout(
    context: Context,
    private val router: VideoRouter,
    private val eglContext: () -> EglBase.Context,
) : FrameLayout(context) {

    private val renderer = SurfaceViewRenderer(context)
    private var stream = VideoStream.REMOTE
    private var running = false

    init {
        addView(renderer, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
        // A video view is only on screen during a call. While one is visible the display
        // must not time out: a dark screen stops the activity, and that closes the camera.
        keepScreenOn = true
    }

    fun setStream(next: VideoStream) {
        if (next == stream) {
            return
        }
        if (running) {
            router.detach(stream, renderer)
            router.attach(next, renderer)
        }
        stream = next
    }

    fun setMirror(mirror: Boolean) {
        renderer.setMirror(mirror)
    }

    fun setCover(cover: Boolean) {
        val scaling = if (cover) {
            RendererCommon.ScalingType.SCALE_ASPECT_FILL
        } else {
            RendererCommon.ScalingType.SCALE_ASPECT_FIT
        }
        renderer.setScalingType(scaling)
    }

    /** Must be set before the view enters the window: Android reads it when the surface is created. */
    fun setOverlay(overlay: Boolean) {
        renderer.setZOrderMediaOverlay(overlay)
    }

    override fun onAttachedToWindow() {
        super.onAttachedToWindow()
        renderer.init(eglContext(), null)
        router.attach(stream, renderer)
        running = true
    }

    override fun onDetachedFromWindow() {
        running = false
        router.detach(stream, renderer)
        // A frame that is still on its way to a released renderer is dropped by the renderer.
        renderer.release()
        super.onDetachedFromWindow()
    }

    /**
     * React Native lays out its views itself and ignores layout requests from native
     * children. The renderer asks for a new layout when the size of the video changes,
     * so the request is carried out here.
     */
    override fun requestLayout() {
        super.requestLayout()
        post {
            measure(
                MeasureSpec.makeMeasureSpec(width, MeasureSpec.EXACTLY),
                MeasureSpec.makeMeasureSpec(height, MeasureSpec.EXACTLY),
            )
            layout(left, top, right, bottom)
        }
    }
}
