package com.focuslock.app

import android.app.admin.DeviceAdminReceiver
import android.content.Context
import android.content.Intent

/**
 * While this app is an active device admin, Android will not let it be uninstalled
 * (the Uninstall button is disabled until admin rights are removed).
 */
class LockAdminReceiver : DeviceAdminReceiver() {
    override fun onDisableRequested(context: Context, intent: Intent): CharSequence =
        if (FocusPrefs.isActive(context))
            "A focus session is running. Focus Lock can't be disabled until it ends."
        else
            "Focus Lock will no longer be protected from uninstalling."
}
