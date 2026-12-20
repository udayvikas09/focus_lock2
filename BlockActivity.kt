package com.focuslock.app

import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.Gravity
import android.view.ViewGroup
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.OnBackPressedCallback
import androidx.appcompat.app.AppCompatActivity

/** Full-screen cover shown on top of a blocked app. */
class BlockActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_PACKAGE = "blocked_package"

        private const val NAVY = "#0B1020"
        private const val EMERALD = "#34D399"
        private const val TEAL = "#14B8A6"
        private const val TEXT = "#E8EEF9"
        private const val MUTED = "#94A3B8"

        private val QUOTES = listOf(
            "The successful warrior is the average person, with laser-like focus.",
            "Where focus goes, energy flows.",
            "You will never reach your destination if you stop to throw stones at every dog that barks.",
            "Do the hard thing now. Scroll later.",
            "Small steps every day add up to big results.",
            "Your future self is watching. Make them proud."
        )
    }

    private lateinit var countdown: TextView
    private lateinit var ring: ProgressRing
    private val handler = Handler(Looper.getMainLooper())

    private val tick = object : Runnable {
        override fun run() {
            if (!FocusPrefs.isActive(this@BlockActivity)) {
                finish()
                return
            }
            countdown.text = formatDuration(FocusPrefs.remainingMs(this@BlockActivity))
            ring.progress = FocusPrefs.progressLeft(this@BlockActivity)
            handler.postDelayed(this, 1000)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        val layout = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            gravity = Gravity.CENTER
            setBackgroundColor(Color.parseColor(NAVY))
            setPadding(dp(32), dp(32), dp(32), dp(32))
        }

        layout.addView(TextView(this).apply {
            text = "Stay focused"
            textSize = 30f
            setTextColor(Color.parseColor(TEXT))
            setTypeface(typeface, Typeface.BOLD)
            gravity = Gravity.CENTER
        })
        layout.addView(TextView(this).apply {
            text = "This app is blocked until your session ends."
            textSize = 15f
            setTextColor(Color.parseColor(MUTED))
            gravity = Gravity.CENTER
            setPadding(0, dp(10), 0, dp(32))
        })

        // Ring with the countdown in the middle
        ring = ProgressRing(this).apply {
            arcColor = Color.parseColor(EMERALD)
            trackColor = Color.parseColor("#3334D399")
        }
        countdown = TextView(this).apply {
            textSize = 44f
            setTextColor(Color.parseColor(EMERALD))
            gravity = Gravity.CENTER
            typeface = Typeface.create("sans-serif-medium", Typeface.NORMAL)
        }
        val ringFrame = FrameLayout(this)
        ringFrame.addView(ring, FrameLayout.LayoutParams(dp(230), dp(230), Gravity.CENTER))
        ringFrame.addView(countdown, FrameLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.CENTER
        ))
        layout.addView(ringFrame, LinearLayout.LayoutParams(dp(230), dp(230)))

        val goal = FocusPrefs.activeIntent(this)
        if (goal.isNotBlank()) {
            layout.addView(TextView(this).apply {
                text = "Your goal: $goal"
                textSize = 15f
                setTextColor(Color.parseColor(EMERALD))
                setTypeface(typeface, Typeface.BOLD)
                gravity = Gravity.CENTER
                setPadding(dp(8), dp(28), dp(8), 0)
            })
        }
        layout.addView(TextView(this).apply {
            text = "\u201C" + QUOTES.random() + "\u201D"
            textSize = 14f
            setTextColor(Color.parseColor(MUTED))
            setTypeface(typeface, Typeface.ITALIC)
            gravity = Gravity.CENTER
            setPadding(dp(8), dp(if (goal.isBlank()) 28 else 14), dp(8), 0)
        })
        layout.addView(TextView(this).apply {
            text = "Distractions blocked today: ${FocusPrefs.blocksToday(this@BlockActivity)}"
            textSize = 13f
            setTextColor(Color.parseColor(TEAL))
            gravity = Gravity.CENTER
            setPadding(0, dp(14), 0, 0)
        })

        layout.addView(Button(this).apply {
            text = "Go to home screen"
            isAllCaps = false
            textSize = 16f
            setTextColor(Color.parseColor("#04231A"))
            setTypeface(typeface, Typeface.BOLD)
            background = GradientDrawable(
                GradientDrawable.Orientation.LEFT_RIGHT,
                intArrayOf(Color.parseColor(EMERALD), Color.parseColor(TEAL))
            ).apply { cornerRadius = dp(28).toFloat() }
            setPadding(dp(32), dp(14), dp(32), dp(14))
            setOnClickListener { goHome() }
        }, LinearLayout.LayoutParams(
            ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT
        ).apply { topMargin = dp(32) })

        setContentView(layout)

        // Back goes to the home screen instead of returning to the blocked app
        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() = goHome()
        })
    }

    override fun onResume() {
        super.onResume()
        handler.post(tick)
    }

    override fun onPause() {
        super.onPause()
        handler.removeCallbacks(tick)
    }

    private fun goHome() {
        startActivity(Intent(Intent.ACTION_MAIN).apply {
            addCategory(Intent.CATEGORY_HOME)
            addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        })
        finish()
    }
}
