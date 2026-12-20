import { Volume2, VolumeX } from 'lucide-react';
import { SOUNDSCAPE_OPTIONS, type SoundscapeMode } from '../lib/audio';

interface SoundscapeControlProps {
  mode: SoundscapeMode;
  volume: number;
  onModeChange: (mode: SoundscapeMode) => void;
  onVolumeChange: (volume: number) => void;
  compact?: boolean;
}

export function SoundscapeControl({
  mode,
  volume,
  onModeChange,
  onVolumeChange,
  compact = false,
}: SoundscapeControlProps) {
  const isPlaying = mode !== 'off';

  return (
    <div className={compact ? 'w-full max-w-md' : 'fl-card rounded-[24px] p-5 sm:p-6'}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-2xl border"
            style={{
              backgroundColor: isPlaying ? 'var(--fl-accent-soft)' : 'rgba(255,255,255,0.04)',
              borderColor: isPlaying ? 'var(--fl-accent-soft-border)' : 'var(--fl-border)',
              color: isPlaying ? 'var(--fl-accent)' : 'var(--fl-text-muted)',
            }}
          >
            {isPlaying ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          </span>
          <span
            className={compact ? 'text-base font-bold' : 'text-[22px] font-bold tracking-tight'}
          >
            Ambient audio
          </span>
        </div>

        <div className="flex items-center gap-2">
          {isPlaying && (
            <span aria-hidden="true" className="flex h-3.5 items-end gap-[2.5px]">
              <span
                className="fl-wave-bar h-full w-[2.5px] rounded-full"
                style={{ backgroundColor: 'var(--fl-accent)', animationDelay: '0ms' }}
              />
              <span
                className="fl-wave-bar h-full w-[2.5px] rounded-full"
                style={{ backgroundColor: 'var(--fl-accent)', animationDelay: '220ms' }}
              />
              <span
                className="fl-wave-bar h-full w-[2.5px] rounded-full"
                style={{ backgroundColor: 'var(--fl-accent)', animationDelay: '440ms' }}
              />
            </span>
          )}
          <span
            className="text-xs font-semibold"
            style={{ color: isPlaying ? 'var(--fl-accent-soft-text)' : 'var(--fl-text-subtle)' }}
          >
            {isPlaying ? 'Playing' : 'Off'}
          </span>
        </div>
      </div>

      <div
        className="mt-4 grid grid-cols-2 gap-1.5 rounded-full border p-1 sm:grid-cols-4"
        style={{
          backgroundColor: 'var(--fl-surface-subtle)',
          borderColor: 'var(--fl-border)',
        }}
      >
        {SOUNDSCAPE_OPTIONS.map((opt) => {
          const active = opt.id === mode;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onModeChange(opt.id)}
              className="fl-press min-h-[44px] whitespace-nowrap rounded-full px-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
              style={
                active
                  ? {
                      backgroundImage: 'var(--fl-accent-gradient)',
                      color: 'var(--fl-on-accent)',
                      boxShadow: '0 4px 14px rgba(20, 184, 166, 0.3)',
                      outlineColor: 'var(--fl-accent)',
                    }
                  : {
                      backgroundColor: 'transparent',
                      color: 'var(--fl-text-muted)',
                      outlineColor: 'var(--fl-accent)',
                    }
              }
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {isPlaying && (
        <label className="mt-4 flex items-center gap-3 px-1">
          <span className="text-xs font-medium" style={{ color: 'var(--fl-text-muted)' }}>
            Level
          </span>
          <input
            type="range"
            min={0.05}
            max={1}
            step={0.05}
            value={volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Ambient audio volume"
            className="h-1.5 flex-1 cursor-pointer appearance-none rounded-full accent-[#34D399]"
            style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}
          />
          <span
            className="font-mono-tabular w-10 text-right text-xs font-semibold"
            style={{ color: 'var(--fl-accent-soft-text)' }}
          >
            {Math.round(volume * 100)}%
          </span>
        </label>
      )}
    </div>
  );
}
