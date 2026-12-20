import { useState } from 'react';
import type { AppCategory } from '../lib/apps';
import { Dialog } from './Dialog';

interface CustomAppDialogProps {
  onCancel: () => void;
  onAdd: (label: string, category: AppCategory) => void;
}

const CATEGORIES: { id: AppCategory; label: string }[] = [
  { id: 'social', label: 'Social' },
  { id: 'video', label: 'Video' },
  { id: 'game', label: 'Game' },
  { id: 'other', label: 'Utility' },
];

export function CustomAppDialog({ onCancel, onAdd }: CustomAppDialogProps) {
  const [label, setLabel] = useState('');
  const [category, setCategory] = useState<AppCategory>('social');

  const handleSubmit = () => {
    const trimmed = label.trim();
    if (!trimmed) return;
    onAdd(trimmed, category);
  };

  return (
    <Dialog
      title="Add custom app or site"
      description="Add any app or domain not listed in the default catalog."
      onClose={onCancel}
    >
      <div className="space-y-4">
        <label className="block">
          <span className="text-xs font-medium" style={{ color: 'var(--fl-text-muted)' }}>
            Name or website
          </span>
          <input
            type="text"
            autoFocus
            maxLength={48}
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSubmit();
            }}
            placeholder="e.g. news.ycombinator.com or Threads"
            className="mt-1.5 min-h-[48px] w-full rounded-2xl border px-4 text-sm outline-none focus:border-[var(--fl-accent)]"
            style={{
              borderColor: 'var(--fl-border-strong)',
              backgroundColor: 'var(--fl-surface-subtle)',
              color: 'var(--fl-text)',
            }}
          />
        </label>

        <div>
          <span className="text-xs font-medium" style={{ color: 'var(--fl-text-muted)' }}>
            Category
          </span>
          <div className="mt-2 grid grid-cols-4 gap-1.5">
            {CATEGORIES.map((c) => {
              const selected = c.id === category;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setCategory(c.id)}
                  className="fl-press min-h-[44px] rounded-full border text-xs font-semibold"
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
                  {c.label}
                </button>
              );
            })}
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
            onClick={handleSubmit}
            disabled={!label.trim()}
            className="fl-btn-accent min-h-[48px] rounded-full px-6 text-sm font-semibold disabled:opacity-45"
          >
            Add &amp; block
          </button>
        </div>
      </div>
    </Dialog>
  );
}
