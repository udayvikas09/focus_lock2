package com.focuslock.app

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.view.accessibility.AccessibilityEvent

/**
 * Watches the foreground app during a session.
 *  - Blocked apps are covered by BlockActivity right away.
 *  - Settings / installer screens that mention "Focus Lock" (uninstall, force stop,
 *    accessibility, notification access, device admin) are sent back to the home screen.
 */
class AppBlockerService : AccessibilityService() {

    private val guardedPackages = setOf(
        "com.android.settings",
        "com.android.packageinstaller",
        "com.google.android.packageinstaller",
        "com.google.android.permissioncontroller",
        "com.android.vending",
        "com.samsung.android.packageinstaller"
    )

    override fun onAccessibilityEvent(event: AccessibilityEvent?) {
        val pkg = event?.packageName?.toString() ?: return
        if (pkg == packageName) return
        if (!FocusPrefs.isActive(this)) return

        if (pkg in FocusPrefs.blocked(this)) {
            showBlockScreen(pkg)
            return
        }

        if (pkg in guardedPackages) {
            val root = rootInActiveWindow ?: return
            val hits = root.findAccessibilityNodeInfosByText("Focus Lock")
            if (!hits.isNullOrEmpty()) {
                performGlobalAction(GLOBAL_ACTION_HOME)
            }
        }
    }

    private var lastBlockMs = 0L

    private fun showBlockScreen(blockedPackage: String) {
        // Count one "distraction blocked" per attempt (events fire many times a second)
        val now = System.currentTimeMillis()
        if (now - lastBlockMs > 5_000L) FocusPrefs.addBlock(this)
        lastBlockMs = now

        val intent = Intent(this, BlockActivity::class.java).apply {
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
            putExtra(BlockActivity.EXTRA_PACKAGE, blockedPackage)
        }
        startActivity(intent)
    }

    override fun onInterrupt() {}
}
