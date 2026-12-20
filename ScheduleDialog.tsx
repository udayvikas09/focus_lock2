import { useState } from 'react';
import { DAY_NAMES } from '../lib/format';
import type { Schedule } from '../lib/focusPrefs';
import { Dialog } from './Dialog';

interface ScheduleDialogProps {
  onCancel: () => void;
  onSave: (schedule: Schedule) => void;
  onError: (msg: string) => void;
}

function parseTimeToMinutes(value: string): number | null {
  const [hStr, mStr] = value.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export function ScheduleDialog({ onCancel, onSave, onError }: ScheduleDialogProps) {
  const [startTime, setStartTime] = useState('21:00');
  const [endTime, setEndTime] = useState('22:00');
  const [checked, setChecked] = useState<boolean[]>(() => Array(7).fill(true));

  const toggleDay = (idx: number) => {
    setChecked((prev) => prev.map((v, i) => (i === idx ? !v : v)));
  };

  const handleSave = () => {
    const startMin = parseTimeToMinutes(startTime);
    const endMin = parseTimeToMinutes(endTime);
    if (startMin === null || endMin === null) return;
    if (startMin === endMin) {
      onError("Start and end can't be the same.");
      return;
    }
    let mask = 0;
    for (let i = 0; i < 7; i++) {
      if (checked[i]) mask |= 1 << i;
    }
    if (mask === 0) {
      onError('Pick at least one day.');
      return;
    }
    onSave({ startMin, endMin, days: mask });
  };

  return (
    <Dialog
      title="Add schedule"
      description="Focus Lock activates automatically during this window."
      onClose={onCancel}
    >
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-xs font-medium" style={{ color: 'var(--fl-text-muted)' }}>
              Starts at
            </span>
            <input
              type="time"
              value={startTime}
              onChange={(e) => setStartTime(e.target.value)}
              className="font-mono-tabular mt-1.5 min-h-[48px] w-full rounded-2xl border px-3.5 text-sm outline-none focus:border-[var(--fl-accent)]"
              style={{
                borderColor: 'var(--fl-border-strong)',
                backgroundColor: 'var(--fl-surface-subtle)',
                color: 'var(--fl-text)',
                colorScheme: 'dark',
              }}
            />
          </label>
          <label className="block">
            <span className="text-xs font-medium" style={{ color: 'var(--fl-text-muted)' }}>
              Ends at
            </span>
            <input
              type="time"
              value={endTime}
              onChange={(e) => setEndTime(e.target.value)}
              className="font-mono-tabular mt-1.5 min-h-[48px] w-full rounded-2xl border px-3.5 text-sm outline-none focus:border-[var(--fl-accent)]"
              style={{
                borderColor: 'var(--fl-border-strong)',
                backgroundColor: 'var(--fl-surface-subtle)',
                color: 'var(--fl-text)',
                colorScheme: 'dark',
              }}
            />
          </label>
        </div>

        <div>
          <span className="text-xs font-medium" style={{ color: 'var(--fl-text-muted)' }}>
            Repeat on
          </span>
          <div className="mt-2 grid grid-cols-7 gap-1.5">
            {DAY_NAMES.map((day, idx) => (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(idx)}
                className="fl-press min-h-[48px] rounded-full border text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
                style={
                  checked[idx]
                    ? {
                        backgroundImage: 'var(--fl-accent-gradient)',
                        borderColor: 'transparent',
                        color: 'var(--fl-on-accent)',
                        outlineColor: 'var(--fl-accent)',
                      }
                    : {
                        borderColor: 'var(--fl-border)',
                        backgroundColor: 'var(--fl-surface-subtle)',
                        color: 'var(--fl-text-muted)',
                        outlineColor: 'var(--fl-accent)',
                      }
                }
              >
                {day.slice(0, 2)}
              </button>
            ))}
          </div>
        </div>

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
            Save schedule
          </button>
        </div>
      </div>
    </Dialog>
  );
}
