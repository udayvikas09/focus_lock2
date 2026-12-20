package com.focuslock.app

import android.app.admin.DevicePolicyManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.provider.Settings
import android.util.Base64
import androidx.core.app.NotificationManagerCompat
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin
import java.io.ByteArrayOutputStream

/**
 * The bridge between the web UI and the native blocker. The web code calls these methods
 * through the "FocusNative" plugin (see src/lib/native.ts).
 */
@CapacitorPlugin(name = "FocusNative")
class FocusNativePlugin : Plugin() {

    private var billing: BillingManager? = null

    override fun load() {
        billing = BillingManager(context) { notifyListeners("billing", billingState()) }
        billing?.start()
    }

    override fun handleOnResume() {
        billing?.refreshPurchases()
    }

    override fun handleOnDestroy() {
        billing?.end()
    }

    // ---------------- Permissions ----------------

    private fun adminComponent() = ComponentName(context, LockAdminReceiver::class.java)

    private fun accessibilityOn(): Boolean {
        val enabled = Settings.Secure.getString(
            context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES
        ) ?: return false
        return enabled.contains("${context.packageName}/${AppBlockerService::class.java.name}")
    }

    private fun notificationAccessOn(): Boolean =
        NotificationManagerCompat.getEnabledListenerPackages(context).contains(context.packageName)

    private fun deviceAdminOn(): Boolean {
        val dpm = context.getSystemService(Context.DEVICE_POLICY_SERVICE) as DevicePolicyManager
        return dpm.isAdminActive(adminComponent())
    }

    @PluginMethod
    fun getPermissions(call: PluginCall) {
        val result = JSObject()
        result.put("accessibility", accessibilityOn())
        result.put("notifications", notificationAccessOn())
        result.put("deviceAdmin", deviceAdminOn())
        call.resolve(result)
    }

    @PluginMethod
    fun openPermission(call: PluginCall) {
        val key = call.getString("key")
        val intent = when (key) {
            "accessibility" -> Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)
            "notifications" -> Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
            "deviceAdmin" -> Intent(DevicePolicyManager.ACTION_ADD_DEVICE_ADMIN).apply {
                putExtra(DevicePolicyManager.EXTRA_DEVICE_ADMIN, adminComponent())
                putExtra(
                    DevicePolicyManager.EXTRA_ADD_EXPLANATION,
                    "Stops Focus Lock from being uninstalled during a focus session."
                )
            }
            else -> null
        }
        if (intent == null) {
            call.reject("Unknown permission")
            return
        }
        activity.startActivity(intent)
        call.resolve()
    }

    // ---------------- Installed apps ----------------

    private fun categoryName(category: Int): String = when (category) {
        ApplicationInfo.CATEGORY_SOCIAL -> "social"
        ApplicationInfo.CATEGORY_GAME -> "game"
        ApplicationInfo.CATEGORY_VIDEO -> "video"
        else -> "other"
    }

    private fun iconToDataUrl(drawable: Drawable): String {
        val size = 96
        val bitmap = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
        val canvas = Canvas(bitmap)
        drawable.setBounds(0, 0, size, size)
        drawable.draw(canvas)
        val out = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.PNG, 100, out)
        bitmap.recycle()
        return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
    }

    @PluginMethod
    fun getInstalledApps(call: PluginCall) {
        val pm = context.packageManager
        val launcherIntent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val seen = HashSet<String>()
        val apps = JSArray()
        for (info in pm.queryIntentActivities(launcherIntent, 0)) {
            val pkg = info.activityInfo.packageName
            if (pkg == context.packageName || !seen.add(pkg)) continue
            val category = try {
                categoryName(pm.getApplicationInfo(pkg, 0).category)
            } catch (e: Exception) {
                "other"
            }
            val icon = try {
                iconToDataUrl(info.loadIcon(pm))
            } catch (e: Exception) {
                ""
            }
            val item = JSObject()
            item.put("packageName", pkg)
            item.put("label", info.loadLabel(pm).toString())
            item.put("category", category)
            item.put("icon", icon)
            apps.put(item)
        }
        val result = JSObject()
        result.put("apps", apps)
        call.resolve(result)
    }

    // ---------------- Lock state ----------------

    @PluginMethod
    fun sync(call: PluginCall) {
        val endMs = call.data.optLong("endMs", 0L)
        val totalMs = call.data.optLong("totalMs", 0L)
        val intent = call.getString("intent") ?: ""
        val schedules = call.getString("schedules") ?: ""
        val packages = HashSet<String>()
        val array = call.getArray("packages")
        if (array != null) {
            for (i in 0 until array.length()) packages.add(array.getString(i))
        }
        FocusPrefs.syncSession(context, endMs, totalMs, packages, intent)
        FocusPrefs.setSchedules(context, schedules)
        call.resolve()
    }

    @PluginMethod
    fun getStats(call: PluginCall) {
        val result = JSObject()
        result.put("blocksToday", FocusPrefs.blocksToday(context))
        result.put("active", FocusPrefs.isActive(context))
        call.resolve(result)
    }

    // ---------------- Billing ----------------

    private fun billingState(): JSObject {
        val b = billing
        val result = JSObject()
        result.put("queried", b?.queried == true)
        result.put("premium", b?.premiumActive == true)
        result.put("available", b?.productDetails != null)
        result.put("monthly", b?.priceText(BillingManager.PLAN_MONTHLY) ?: "")
        result.put("yearly", b?.priceText(BillingManager.PLAN_YEARLY) ?: "")
        return result
    }

    @PluginMethod
    fun getBilling(call: PluginCall) {
        call.resolve(billingState())
    }

    @PluginMethod
    fun refreshBilling(call: PluginCall) {
        billing?.start()
        call.resolve(billingState())
    }

    @PluginMethod
    fun purchase(call: PluginCall) {
        val plan = call.getString("plan") ?: BillingManager.PLAN_MONTHLY
        // Google's payment sheet must be opened from the main thread
        activity.runOnUiThread {
            val started = billing?.launchPurchase(activity, plan) ?: false
            val result = JSObject()
            result.put("started", started)
            call.resolve(result)
        }
    }
}
