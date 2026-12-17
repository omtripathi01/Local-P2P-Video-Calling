package com.localcall

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost
import com.localcall.bridge.P2PCallPackage
import com.localcall.di.AppContainer

class MainApplication : Application(), ReactApplication {

    /** Core objects with application lifetime. */
    val container: AppContainer by lazy { AppContainer(this) }

    override val reactHost: ReactHost by lazy {
        getDefaultReactHost(
            context = applicationContext,
            // Autolinked libraries, plus this app's own native module.
            packageList = PackageList(this).packages.apply { add(P2PCallPackage(container)) },
        )
    }

    override fun onCreate() {
        super.onCreate()
        loadReactNative(this)
    }
}
