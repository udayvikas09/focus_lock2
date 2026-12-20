package com.focuslock.app

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/** Dismisses every incoming notification while a session is active. */
class NotificationBlockerService : NotificationListenerService() {

    override fun onListenerConnected() {
        if (FocusPrefs.isActive(this)) {
            // Clear whatever is already in the shade (calls/alarms are kept)
            activeNotifications?.forEach { handle(it) }
        }
    }

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        handle(sbn)
    }

    private fun handle(sbn: StatusBarNotification) {
        if (!FocusPrefs.isActive(this)) return
        if (sbn.packageName == packageName) return
        val category = sbn.notification.category
        // Keep incoming calls and alarms so you can't miss an emergency call or wake-up alarm
        if (category == Notification.CATEGORY_CALL || category == Notification.CATEGORY_ALARM) return
        if (sbn.isOngoing && !sbn.isClearable) return
        cancelNotification(sbn.key)
    }
}
