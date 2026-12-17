package com.localcall.core.call

import android.Manifest
import android.content.Context
import android.content.pm.PackageManager
import com.localcall.core.common.AppError
import com.localcall.core.common.ErrorCode

/**
 * Checks that the user allowed camera and microphone.
 *
 * JavaScript asks the user. The core checks again before it opens either device,
 * because it does not trust its caller: opening the camera without permission crashes.
 */
class MediaPermissionChecker(private val context: Context) {

    fun requireGranted() {
        val missing = REQUIRED.filter { context.checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }
        if (missing.isNotEmpty()) {
            throw AppError(ErrorCode.PERMISSION_DENIED, "Missing permission: ${missing.joinToString()}")
        }
    }

    private companion object {
        val REQUIRED = listOf(Manifest.permission.CAMERA, Manifest.permission.RECORD_AUDIO)
    }
}
