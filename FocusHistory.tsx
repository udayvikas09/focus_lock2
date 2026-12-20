import { History, Trash2 } from 'lucide-react';
import type { SessionRecord } from '../lib/focusPrefs';
import { fmtMinutes } from '../lib/format';

interface DayActivity {
  key: string;
  label: string;
  minutes: number;
  isToday: boolean;
}

interface FocusHistoryProps {
  days: DayActivity[];
  sessions: SessionRecord[];
  onClearHistory: () => void;
}

function formatSessionDate(ms: number): string {
  const d = new Date(ms);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  if (sameDay) return `Today, ${time}`;
  const date = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `${date}, ${time}`;
}

export function FocusHistory({ days, sessions, onClearHistory }: FocusHistoryProps) {
  const maxMinutes = Math.max(60, ...days.map((d) => d.minutes));
  const weeklyTotal = days.reduce((sum, d) => sum + d.minutes, 0);

  return (
    <section className="fl-card overflow-hidden rounded-[24px]">
      <div
        className="grid grid-cols-1 divide-y lg:grid-cols-12 lg:divide-x lg:divide-y-0"
        style={{ borderColor: 'var(--fl-border)' }}
      >
        {/* Left: 7-day activity bars */}
        <div
          className="flex flex-col justify-between p-5 sm:p-6 lg:col-span-5"
          style={{ borderColor: 'var(--fl-border)' }}
        >
          <div className="flex items-baseline justify-between gap-4">
            <div>
              <h2 className="text-[22px] font-bold tracking-tight">Last 7 days</h2>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--fl-text-muted)' }}>
                Daily focus minutes
              </p>
            </div>
            <span
              className="font-mono-tabular text-base font-bold"
              style={{ color: 'var(--fl-accent)' }}
            >
              {fmtMinutes(weeklyTotal)}
            </span>
          </div>

          <div className="mt-7 grid grid-cols-7 items-end gap-2">
            {days.map((day) => {
              const pct =
                day.minutes > 0 ? Math.max(14, Math.round((day.minutes / maxMinutes) * 100)) : 5;
              return (
                <div
                  key={day.key}
                  className="flex flex-col items-center gap-2"
                  title={`${day.minutes} min`}
                >
                  <span
                    className="font-mono-tabular text-[11px] font-medium"
                    style={{
                      color: day.minutes > 0 ? 'var(--fl-text-muted)' : 'transparent',
                    }}
                  >
                    {day.minutes}m
                  </span>
                  <div
                    className="flex h-24 w-full items-end overflow-hidden rounded-full p-0.5"
                    style={{ backgroundColor: 'rgba(255,255,255,0.04)' }}
                  >
                    <div
                      className="w-full rounded-full transition-all duration-300"
                      style={{
                        height: `${pct}%`,
                        backgroundImage:
                          day.minutes > 0
                            ? 'var(--fl-accent-gradient)'
                            : undefined,
                        backgroundColor:
                          day.minutes > 0 ? undefined : 'rgba(255,255,255,0.08)',
                        opacity: day.minutes > 0 ? (day.isToday ? 1 : 0.6) : 1,
                        boxShadow:
                          day.minutes > 0 && day.isToday
                            ? '0 0 12px rgba(52, 211, 153, 0.45)'
                            : 'none',
                      }}
                    />
                  </div>
                  <span
                    className="text-xs font-semibold"
                    style={{
                      color: day.isToday ? 'var(--fl-accent)' : 'var(--fl-text-subtle)',
                    }}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Recent sessions log */}
        <div className="lg:col-span-7">
          <div
            className="flex items-center justify-between gap-4 border-b px-5 py-4 sm:px-6"
            style={{ borderColor: 'var(--fl-border)' }}
          >
            <div>
              <h2 className="text-[22px] font-bold tracking-tight">Recent sessions</h2>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--fl-text-muted)' }}>
                Commitment log saved locally on this device
              </p>
            </div>
            {sessions.length > 0 && (
              <button
                type="button"
                onClick={onClearHistory}
                className="fl-press inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold hover:bg-[var(--fl-surface-elevated)]"
                style={{
                  borderColor: 'var(--fl-border)',
                  color: 'var(--fl-text-muted)',
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear
              </button>
            )}
          </div>

          {sessions.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
              <div
                className="mb-3 flex h-12 w-12 items-center justify-center rounded-full"
                style={{
                  backgroundColor: 'var(--fl-accent-soft)',
                  color: 'var(--fl-accent)',
                }}
              >
                <History className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold">No sessions yet</p>
              <p
                className="mt-1 max-w-xs text-xs leading-relaxed"
                style={{ color: 'var(--fl-text-muted)' }}
              >
                Start a focus lock with an optional intention to build your history.
              </p>
            </div>
          ) : (
            <div className="fl-scroll max-h-[240px] overflow-y-auto">
              <ul>
                {sessions.slice(0, 8).map((session) => (
                  <li
                    key={session.id}
                    className="flex min-h-[58px] items-center justify-between gap-4 border-b px-5 py-3.5 last:border-b-0 sm:px-6"
                    style={{ borderColor: 'var(--fl-border)' }}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">
                        {session.intent || 'Focus session'}
                      </div>
                      <div
                        className="mt-0.5 flex items-center gap-1.5 text-xs"
                        style={{ color: 'var(--fl-text-muted)' }}
                      >
                        <span className="tabular-nums">{formatSessionDate(session.startedAt)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">{session.appCount} apps blocked</span>
                      </div>
                    </div>
                    <span
                      className="font-mono-tabular shrink-0 rounded-full px-3 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--fl-accent-soft)',
                        color: 'var(--fl-accent-soft-text)',
                      }}
                    >
                      {fmtMinutes(session.minutes)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
