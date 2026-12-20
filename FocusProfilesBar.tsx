import { BookOpen, Bookmark, BookmarkPlus, Brain, Moon, X } from 'lucide-react';
import { useState } from 'react';
import type { FocusProfile } from '../lib/focusPrefs';
import { Dialog } from './Dialog';

interface FocusProfilesBarProps {
  profiles: FocusProfile[];
  activeProfileId: string | null;
  onApply: (profile: FocusProfile) => void;
  onSaveCurrent: (name: string) => void;
  onRemove: (id: string) => void;
}

function ProfileIcon({ id }: { id: string }) {
  if (id === 'deep-work') return <Brain className="h-4 w-4 shrink-0" />;
  if (id === 'study-sprint') return <BookOpen className="h-4 w-4 shrink-0" />;
  if (id === 'wind-down') return <Moon className="h-4 w-4 shrink-0" />;
  return <Bookmark className="h-4 w-4 shrink-0" />;
}

export function FocusProfilesBar({
  profiles,
  activeProfileId,
  onApply,
  onSaveCurrent,
  onRemove,
}: FocusProfilesBarProps) {
  const [savingOpen, setSavingOpen] = useState(false);
  const [name, setName] = useState('');

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onSaveCurrent(trimmed);
    setName('');
    setSavingOpen(false);
  };

  return (
    <section className="fl-card rounded-[24px] p-5">
      <div className="mb-3.5 flex items-center justify-between gap-3">
        <h2 className="text-[22px] font-bold tracking-tight">Quick profiles</h2>
        <button
          type="button"
          onClick={() => setSavingOpen(true)}
          className="fl-press inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold hover:bg-[var(--fl-surface-elevated)]"
          style={{
            borderColor: 'var(--fl-accent-soft-border)',
            color: 'var(--fl-accent-soft-text)',
            backgroundColor: 'var(--fl-accent-soft)',
          }}
        >
          <BookmarkPlus className="h-3.5 w-3.5" />
          Save current
        </button>
      </div>

      <div className="fl-scroll -mx-1 flex gap-2.5 overflow-x-auto px-1 pb-1">
        {profiles.map((profile) => {
          const isActive = activeProfileId === profile.id;
          return (
            <div
              key={profile.id}
              className="inline-flex shrink-0 items-center rounded-full border transition-all"
              style={
                isActive
                  ? {
                      backgroundImage: 'var(--fl-accent-gradient)',
                      borderColor: 'transparent',
                      color: 'var(--fl-on-accent)',
                      boxShadow: '0 6px 20px rgba(20, 184, 166, 0.28)',
                    }
                  : {
                      backgroundColor: 'var(--fl-surface-subtle)',
                      borderColor: 'var(--fl-border)',
                      color: 'var(--fl-text)',
                    }
              }
            >
              <button
                type="button"
                onClick={() => onApply(profile)}
                className="fl-press inline-flex min-h-[48px] items-center gap-2 whitespace-nowrap px-4 text-sm font-semibold"
              >
                <ProfileIcon id={profile.id} />
                <span>{profile.name}</span>
                <span
                  className="font-mono-tabular text-xs"
                  style={{ opacity: isActive ? 0.8 : 0.6 }}
                >
                  {profile.minutes}m
                </span>
              </button>
              {!profile.builtIn && (
                <button
                  type="button"
                  onClick={() => onRemove(profile.id)}
                  aria-label={`Remove profile ${profile.name}`}
                  className="mr-1.5 flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-black/20"
                  style={{ color: isActive ? 'var(--fl-on-accent)' : 'var(--fl-text-muted)' }}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {savingOpen && (
        <Dialog
          title="Save focus profile"
          description="Saves your current duration, blocked apps, and ambient audio setting."
          onClose={() => setSavingOpen(false)}
        >
          <div className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium" style={{ color: 'var(--fl-text-muted)' }}>
                Profile name
              </span>
              <input
                type="text"
                maxLength={28}
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave();
                }}
                placeholder="e.g. Morning writing"
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border px-4 text-sm outline-none focus:border-[var(--fl-accent)]"
                style={{
                  borderColor: 'var(--fl-border-strong)',
                  backgroundColor: 'var(--fl-surface-subtle)',
                  color: 'var(--fl-text)',
                }}
              />
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSavingOpen(false)}
                className="fl-press min-h-[48px] rounded-full px-5 text-sm font-medium hover:bg-[var(--fl-surface-elevated)]"
                style={{ color: 'var(--fl-text-muted)' }}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!name.trim()}
                className="fl-btn-accent min-h-[48px] rounded-full px-6 text-sm font-semibold disabled:opacity-45"
              >
                Save profile
              </button>
            </div>
          </div>
        </Dialog>
      )}
    </section>
  );
}
