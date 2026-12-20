import { Check, Lightbulb, Plus, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import type { ParkedThought } from '../lib/focusPrefs';

interface ThoughtParkingLotProps {
  thoughts: ParkedThought[];
  onAdd: (text: string) => void;
  onToggle: (id: string) => void;
  onRemove: (id: string) => void;
  onClearDone: () => void;
  compact?: boolean;
}

export function ThoughtParkingLot({
  thoughts,
  onAdd,
  onToggle,
  onRemove,
  onClearDone,
  compact = false,
}: ThoughtParkingLotProps) {
  const [draft, setDraft] = useState('');
  const doneCount = thoughts.filter((t) => t.done).length;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onAdd(trimmed);
    setDraft('');
  };

  return (
    <section
      className={compact ? 'w-full max-w-md text-left' : 'fl-card overflow-hidden rounded-[24px]'}
    >
      <div
        className={
          compact
            ? 'flex items-baseline justify-between gap-3'
            : 'flex items-start justify-between gap-4 border-b px-5 py-4 sm:px-6'
        }
        style={compact ? undefined : { borderColor: 'var(--fl-border)' }}
      >
        <div>
          <h2 className={compact ? 'text-base font-bold' : 'text-[22px] font-bold tracking-tight'}>
            Thought parking lot
          </h2>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--fl-text-muted)' }}>
            {compact
              ? 'Jot down distracting thoughts and handle them after.'
              : 'Capture fleeting tasks without breaking focus.'}
          </p>
        </div>
        {doneCount > 0 && (
          <button
            type="button"
            onClick={onClearDone}
            className="fl-press shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold hover:bg-[var(--fl-surface-elevated)]"
            style={{ color: 'var(--fl-accent-soft-text)' }}
          >
            Clear done ({doneCount})
          </button>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className={compact ? 'mt-3 flex gap-2' : 'flex gap-2.5 px-5 py-4 sm:px-6'}
      >
        <input
          type="text"
          maxLength={120}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Park a thought for later..."
          aria-label="Park a distracting thought"
          className="min-h-[48px] flex-1 rounded-full border px-4 text-sm outline-none transition-colors placeholder:text-[var(--fl-text-subtle)] focus:border-[var(--fl-accent)]"
          style={{
            backgroundColor: 'var(--fl-surface-subtle)',
            borderColor: 'var(--fl-border-strong)',
            color: 'var(--fl-text)',
          }}
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          aria-label="Add thought"
          className="fl-btn-accent inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-semibold disabled:opacity-40 disabled:shadow-none"
        >
          <Plus className="h-4 w-4" />
          Park
        </button>
      </form>

      {thoughts.length === 0 ? (
        !compact && (
          <div className="flex flex-col items-center justify-center px-6 pb-8 pt-2 text-center">
            <div
              className="mb-3 flex h-11 w-11 items-center justify-center rounded-full"
              style={{
                backgroundColor: 'rgba(255,255,255,0.05)',
                color: 'var(--fl-text-muted)',
              }}
            >
              <Lightbulb className="h-5 w-5" />
            </div>
            <p className="max-w-sm text-xs leading-relaxed" style={{ color: 'var(--fl-text-muted)' }}>
              Nothing parked yet. Next time a random urge or errand pops up, drop it here and
              stay on task.
            </p>
          </div>
        )
      ) : (
        <ul
          className={
            compact
              ? 'fl-scroll mt-3 max-h-[168px] overflow-y-auto rounded-2xl border'
              : 'fl-scroll max-h-[240px] overflow-y-auto border-t'
          }
          style={
            compact
              ? {
                  borderColor: 'var(--fl-border)',
                  backgroundColor: 'var(--fl-surface-subtle)',
                }
              : { borderColor: 'var(--fl-border)' }
          }
        >
          {thoughts.map((item) => (
            <li
              key={item.id}
              className={`flex min-h-[48px] items-center justify-between gap-3 border-b last:border-b-0 ${
                compact ? 'px-4 py-2' : 'px-5 py-2.5 sm:px-6'
              }`}
              style={{ borderColor: 'var(--fl-border)' }}
            >
              <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={item.done}
                  onChange={() => onToggle(item.id)}
                  className="peer sr-only"
                />
                <span
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"
                  style={
                    item.done
                      ? {
                          backgroundImage: 'var(--fl-accent-gradient)',
                          borderColor: 'transparent',
                          color: 'var(--fl-on-accent)',
                          outlineColor: 'var(--fl-accent)',
                        }
                      : {
                          borderColor: 'var(--fl-border-strong)',
                          backgroundColor: 'transparent',
                          outlineColor: 'var(--fl-accent)',
                        }
                  }
                >
                  {item.done && <Check className="h-3 w-3 stroke-[3]" />}
                </span>
                <span
                  className={`truncate text-sm ${item.done ? 'line-through opacity-50' : ''}`}
                >
                  {item.text}
                </span>
              </label>

              <button
                type="button"
                onClick={() => onRemove(item.id)}
                aria-label={`Delete thought ${item.text}`}
                className="fl-press flex h-9 w-9 shrink-0 items-center justify-center rounded-full hover:bg-[var(--fl-surface-elevated)]"
                style={{ color: 'var(--fl-text-subtle)' }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
