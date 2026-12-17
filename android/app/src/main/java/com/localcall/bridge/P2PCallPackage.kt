package com.localcall.bridge

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.facebook.react.uimanager.ViewManager
import com.localcall.bridge.spec.NativeP2PCallSpec
import com.localcall.bridge.video.RTCVideoViewManager
import com.localcall.di.AppContainer

/**
 * Tells React Native what this app adds on the native side, and how to create it: the
 * `P2PCall` module (commands and events) and the `RTCVideoView` component (video).
 */
class P2PCallPackage(private val container: AppContainer) : BaseReactPackage() {

    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
        when (name) {
            NativeP2PCallSpec.NAME -> P2PCallModule(reactContext, container)
            RTCVideoViewManager.NAME -> RTCVideoViewManager(container)
            else -> null
        }

    override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
        listOf(RTCVideoViewManager(container))

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
        ReactModuleInfoProvider {
            mapOf(
                NativeP2PCallSpec.NAME to moduleInfo(NativeP2PCallSpec.NAME, P2PCallModule::class.java),
                RTCVideoViewManager.NAME to moduleInfo(RTCVideoViewManager.NAME, RTCVideoViewManager::class.java),
            )
        }

    private fun moduleInfo(name: String, type: Class<*>): ReactModuleInfo =
        ReactModuleInfo(
            name,
            type.name,
            false, // canOverrideExistingModule
            false, // needsEagerInit: created when JavaScript first asks for it
            false, // isCxxModule
            true, // isTurboModule
        )
}
