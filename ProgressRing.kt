package com.focuslock.app

import android.content.Context
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.RectF
import android.view.View

/** A circular progress ring that shrinks as the lock time runs out. */
class ProgressRing(context: Context) : View(context) {

    var progress: Float = 1f
        set(value) {
            field = value.coerceIn(0f, 1f)
            invalidate()
        }

    var trackColor: Int = 0x3334D399
    var arcColor: Int = 0xFF34D399.toInt()

    private val strokePx = context.dp(12).toFloat()
    private val rect = RectF()
    private val paint = Paint(Paint.ANTI_ALIAS_FLAG).apply {
        style = Paint.Style.STROKE
        strokeCap = Paint.Cap.ROUND
        strokeWidth = strokePx
    }

    override fun onDraw(canvas: Canvas) {
        val half = strokePx / 2f
        rect.set(half, half, width - half, height - half)
        paint.color = trackColor
        canvas.drawArc(rect, 0f, 360f, false, paint)
        paint.color = arcColor
        canvas.drawArc(rect, -90f, 360f * progress, false, paint)
    }
}
