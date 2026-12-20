import { useId } from 'react';

interface ProgressRingProps {
  /** 0..1 fraction of time remaining or daily goal progress */
  progress: number;
  size?: number;
  strokeWidth?: number;
  pulsing?: boolean;
}

const TICK_COUNT = 48;

/** Precision chronometer-inspired circular progress ring with emerald-to-teal gradient stroke and dial ticks. */
export function ProgressRing({
  progress,
  size = 248,
  strokeWidth = 11,
  pulsing = false,
}: ProgressRingProps) {
  const gradId = useId();
  const clamped = Math.min(1, Math.max(0, progress));
  const center = size / 2;
  const tickOuterR = size / 2 - 2;
  const radius = size / 2 - strokeWidth / 2 - 12;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);

  return (
    <div
      className="relative flex items-center justify-center"
      style={{ width: size, height: size }}
    >
      {/* Multi-layered soft ambient glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-2 rounded-full ${pulsing ? 'fl-pulse-ring' : ''}`}
        style={{
          background:
            'radial-gradient(circle, rgba(20, 184, 166, 0.28) 0%, rgba(52, 211, 153, 0.1) 42%, transparent 72%)',
        }}
      />

      {/* Inner glass dial plate */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute rounded-full border"
        style={{
          width: radius * 2 - strokeWidth - 10,
          height: radius * 2 - strokeWidth - 10,
          background:
            'radial-gradient(circle at 50% 25%, rgba(255, 255, 255, 0.05) 0%, rgba(11, 16, 32, 0.45) 75%)',
          borderColor: 'rgba(255, 255, 255, 0.06)',
        }}
      />

      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        aria-hidden="true"
        className="relative"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6EE7B7" />
            <stop offset="45%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#14B8A6" />
          </linearGradient>
        </defs>

        {/* Precision radial dial ticks */}
        <g>
          {Array.from({ length: TICK_COUNT }).map((_, i) => {
            const angle = (i / TICK_COUNT) * Math.PI * 2 - Math.PI / 2;
            const isMajor = i % 4 === 0;
            const len = isMajor ? 6 : 3;
            const x1 = center + Math.cos(angle) * (tickOuterR - len);
            const y1 = center + Math.sin(angle) * (tickOuterR - len);
            const x2 = center + Math.cos(angle) * tickOuterR;
            const y2 = center + Math.sin(angle) * tickOuterR;
            const passed = i / TICK_COUNT <= clamped;
            return (
              <line
                key={i}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={
                  passed
                    ? 'rgba(52, 211, 153, 0.55)'
                    : isMajor
                      ? 'rgba(255, 255, 255, 0.2)'
                      : 'rgba(255, 255, 255, 0.08)'
                }
                strokeWidth={isMajor ? 1.75 : 1}
                strokeLinecap="round"
              />
            );
          })}
        </g>

        {/* Base track */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke="var(--fl-ring-track)"
          strokeWidth={strokeWidth}
        />

        {/* Progress gradient arc */}
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          transform={`rotate(-90 ${center} ${center})`}
          style={{
            transition: 'stroke-dashoffset 320ms cubic-bezier(0.16, 1, 0.3, 1)',
            filter: 'drop-shadow(0 0 10px rgba(52, 211, 153, 0.48))',
          }}
        />
      </svg>
    </div>
  );
}
