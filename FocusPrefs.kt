package com.focuslock.app

import android.content.Context
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale

/**
 * A repeating daily lock window. Days is a bit mask: bit 0 = Sunday ... bit 6 = Saturday.
 * If end is earlier than start, the window runs past midnight.
 */
data class Schedule(val startMin: Int, val endMin: Int, val days: Int) {
    companion object {
        fun decode(s: String): Schedule? {
            val p = s.split("|")
            if (p.size != 3) return null
            return try {
                Schedule(p[0].toInt(), p[1].toInt(), p[2].toInt())
            } catch (e: NumberFormatException) {
                null
            }
        }
    }
}

/**
 * Native side of the lock. The web UI decides what to lock and for how long, then pushes it
 * here with sync(). The blocker services read these values, so blocking keeps working even
 * if the UI is closed.
 */
object FocusPrefs {
    private const val FILE = "focus_lock_native"
    private const val KEY_END = "end_time_ms"
    private const val KEY_TOTAL = "session_total_ms"
    private const val KEY_BLOCKED = "blocked_packages"
    private const val KEY_SCHEDULES = "schedules"
    private const val KEY_INTENT = "intent"
    private const val KEY_PREMIUM = "premium"
    private const val KEY_PREMIUM_CHECKED = "premium_checked_ms"
    private const val GRACE_MS = 3L * 24 * 60 * 60 * 1000 // works offline for 3 days

    private fun prefs(ctx: Context) =
        ctx.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE)

    // ---------------- Lock state ----------------

    fun blocked(ctx: Context): Set<String> =
        prefs(ctx).getStringSet(KEY_BLOCKED, emptySet()) ?: emptySet()

    fun activeIntent(ctx: Context): String = prefs(ctx).getString(KEY_INTENT, "") ?: ""

    private fun manualEnd(ctx: Context): Long = prefs(ctx).getLong(KEY_END, 0L)

    /** The moment the current lock ends (manual session or schedule), or 0 if not locked. */
    fun endTime(ctx: Context): Long {
        val now = System.currentTimeMillis()
        val end = maxOf(manualEnd(ctx), scheduleEnd(ctx, now))
        return if (end > now) end else 0L
    }

    fun isActive(ctx: Context): Boolean = endTime(ctx) > 0L

    fun remainingMs(ctx: Context): Long =
        (endTime(ctx) - System.currentTimeMillis()).coerceAtLeast(0L)

    /** 0..1 fraction of the current manual session that is left (schedules show as full). */
    fun progressLeft(ctx: Context): Float {
        val total = prefs(ctx).getLong(KEY_TOTAL, 0L)
        if (total <= 0L) return 1f
        val left = (manualEnd(ctx) - System.currentTimeMillis()).toFloat() / total
        return left.coerceIn(0f, 1f)
    }

    /**
     * Called by the web UI. A running lock can be extended but never shortened or changed from
     * here, so the UI can't be used to cut a session short.
     */
    fun syncSession(ctx: Context, endMs: Long, totalMs: Long, packages: Set<String>, intent: String) {
        val now = System.currentTimeMillis()
        val activeNow = isActive(ctx)
        val newSession = endMs > now && endMs > manualEnd(ctx)
        val ed = prefs(ctx).edit()
        if (newSession) {
            ed.putLong(KEY_END, endMs).putLong(KEY_TOTAL, totalMs).putString(KEY_INTENT, intent)
        }
        if (!activeNow || newSession) {
            ed.putStringSet(KEY_BLOCKED, packages)
        }
        ed.apply()
    }

    /** Schedules use the same text format as the web UI: "start|end|days;start|end|days". */
    fun setSchedules(ctx: Context, raw: String) {
        if (isActive(ctx)) return // can't be edited during a lock
        prefs(ctx).edit().putString(KEY_SCHEDULES, raw).apply()
    }

    // ---------------- Plan (set only by Google Play Billing) ----------------

    fun setPremium(ctx: Context, premium: Boolean) {
        prefs(ctx).edit()
            .putBoolean(KEY_PREMIUM, premium)
            .putLong(KEY_PREMIUM_CHECKED, System.currentTimeMillis())
            .apply()
    }

    fun isPremium(ctx: Context): Boolean {
        val p = prefs(ctx)
        if (!p.getBoolean(KEY_PREMIUM, false)) return false
        return System.currentTimeMillis() - p.getLong(KEY_PREMIUM_CHECKED, 0L) < GRACE_MS
    }

    // ---------------- Schedules (Premium) ----------------

    private fun schedules(ctx: Context): List<Schedule> {
        val raw = prefs(ctx).getString(KEY_SCHEDULES, "") ?: ""
        if (raw.isEmpty()) return emptyList()
        return raw.split(";").mapNotNull { Schedule.decode(it) }
    }

    private fun scheduleEnd(ctx: Context, nowMs: Long): Long {
        if (!isPremium(ctx)) return 0L
        val list = schedules(ctx)
        if (list.isEmpty()) return 0L
        val now = Calendar.getInstance().apply { timeInMillis = nowMs }
        var best = 0L
        for (s in list) {
            val end = windowEnd(s, now)
            if (end > best) best = end
        }
        return best
    }

    private fun windowEnd(s: Schedule, now: Calendar): Long {
        if (s.startMin == s.endMin) return 0L
        val nowMin = now.get(Calendar.HOUR_OF_DAY) * 60 + now.get(Calendar.MINUTE)
        val dow = now.get(Calendar.DAY_OF_WEEK) - 1 // 0 = Sunday
        val today = ((s.days shr dow) and 1) == 1
        val yesterday = ((s.days shr ((dow + 6) % 7)) and 1) == 1
        if (s.startMin < s.endMin) {
            if (today && nowMin >= s.startMin && nowMin < s.endMin) return endAt(now, 0, s.endMin)
        } else {
            if (today && nowMin >= s.startMin) return endAt(now, 1, s.endMin)
            if (yesterday && nowMin < s.endMin) return endAt(now, 0, s.endMin)
        }
        return 0L
    }

    private fun endAt(now: Calendar, dayOffset: Int, minuteOfDay: Int): Long {
        val c = now.clone() as Calendar
        c.add(Calendar.DAY_OF_YEAR, dayOffset)
        c.set(Calendar.HOUR_OF_DAY, minuteOfDay / 60)
        c.set(Calendar.MINUTE, minuteOfDay % 60)
        c.set(Calendar.SECOND, 0)
        c.set(Calendar.MILLISECOND, 0)
        return c.timeInMillis
    }

    // ---------------- Distractions blocked ----------------

    private fun dayKey(): String =
        SimpleDateFormat("yyyyMMdd", Locale.US).format(Calendar.getInstance().time)

    fun blocksToday(ctx: Context): Int = prefs(ctx).getInt("blk_${dayKey()}", 0)

    fun addBlock(ctx: Context) {
        val key = "blk_${dayKey()}"
        val p = prefs(ctx)
        p.edit().putInt(key, p.getInt(key, 0) + 1).apply()
    }
}
