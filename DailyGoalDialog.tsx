import { useState } from 'react';
import { Dialog } from './Dialog';

interface DailyGoalDialogProps {
  currentMinutes: number;
  onCancel: () => void;
  onSave: (minutes: number) => void;
}

const PRESETS = [30, 60, 90, 120, 180] as const;

export function DailyGoalDialog({
  currentMinutes,
  onCancel,
  onSave,
}: DailyGoalDialogProps) {
  const [val, setVal] = useState(String(currentMinutes));

  const handleSave = () => {
    const n = Number.parseInt(val, 10);
    if (Number.isNaN(n) || n < 5) return;
    onSave(Math.min(720, n));
  };

  return (
    <Dialog
      title="Daily focus goal"
      description="Track progress right in your hero ring and daily stats."
      onClose={onCancel}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-5 gap-1.5">
          {PRESETS.map((m) => {
            const selected = val.trim() === String(m);
            return (
              <button
                key={m}
                type="button"
                onClick={() => setVal(String(m))}
                className="fl-press font-mono-tabular min-h-[44px] rounded-full border text-xs font-semibold"
                style={
                  selected
                    ? {
                        backgroundImage: 'var(--fl-accent-gradient)',
                        borderColor: 'transparent',
                        color: 'var(--fl-on-accent)',
                      }
                    : {
                        borderColor: 'var(--fl-border)',
                        backgroundColor: 'var(--fl-surface-subtle)',
                        color: 'var(--fl-text-muted)',
                      }
                }
              >
                {m < 60 ? `${m}m` : `${m / 60}h`}
              </button>
            );
          })}
        </div>

        <label
          className="flex min-h-[50px] items-center justify-between rounded-2xl border px-4 focus-within:border-[var(--fl-accent)]"
          style={{
            borderColor: 'var(--fl-border-strong)',
            backgroundColor: 'var(--fl-surface-subtle)',
          }}
        >
          <span className="text-xs font-medium" style={{ color: 'var(--fl-text-muted)' }}>
            Custom target
          </span>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min={5}
              max={720}
              value={val}
              onChange={(e) => setVal(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSave();
              }}
              className="font-mono-tabular w-16 bg-transparent text-right text-sm font-bold outline-none"
              style={{ color: 'var(--fl-text)' }}
            />
            <span className="text-xs" style={{ color: 'var(--fl-text-subtle)' }}>
              min
            </span>
          </div>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="fl-press min-h-[48px] rounded-full px-5 text-sm font-medium hover:bg-[var(--fl-surface-elevated)]"
            style={{ color: 'var(--fl-text-muted)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="fl-btn-accent min-h-[48px] rounded-full px-6 text-sm font-semibold"
          >
            Save goal
          </button>
        </div>
      </div>
    </Dialog>
  );
}
