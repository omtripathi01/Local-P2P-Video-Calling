package com.localcall.bridge

import com.facebook.react.BaseReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.module.model.ReactModuleInfo
import com.facebook.react.module.model.ReactModuleInfoProvider
import com.localcall.bridge.spec.NativeP2PCallSpec
import com.localcall.di.AppContainer

/** Tells React Native which native modules this app provides, and how to create them. */
class P2PCallPackage(private val container: AppContainer) : BaseReactPackage() {

    override fun getModule(name: String, reactContext: ReactApplicationContext): NativeModule? =
        if (name == NativeP2PCallSpec.NAME) P2PCallModule(reactContext, container) else null

    override fun getReactModuleInfoProvider(): ReactModuleInfoProvider =
        ReactModuleInfoProvider {
            mapOf(
                NativeP2PCallSpec.NAME to ReactModuleInfo(
                    NativeP2PCallSpec.NAME,
                    P2PCallModule::class.java.name,
                    false, // canOverrideExistingModule
                    false, // needsEagerInit: created when JavaScript first asks for it
                    false, // isCxxModule
                    true, // isTurboModule
                ),
            )
        }
}
