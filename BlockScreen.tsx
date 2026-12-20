import { ArrowLeft, Lock, Wind } from 'lucide-react';
import { useEffect, useState } from 'react';
import appIcon from '../assets/images/focus_lock_icon_1797693747050.jpg';
import { FocusPrefs } from '../lib/focusPrefs';
import { formatDuration } from '../lib/format';
import { ProgressRing } from './ProgressRing';

const QUOTES = [
  'The successful warrior is the average person, with laser-like focus.',
  'Where focus goes, energy flows.',
  'You will never reach your destination if you stop to throw stones at every dog that barks.',
  'Do the hard thing now. Scroll later.',
  'Small steps every day add up to big results.',
  'Your future self is watching. Make them proud.',
];

type BreathPhase = 'Inhale' | 'Hold' | 'Exhale';

interface BlockScreenProps {
  appLabel: string;
  intent: string;
  onDismiss: () => void;
}

/** Calm full-screen block surface with pulsing emerald-teal ring, goal reminder, and 10s breath reset. */
export function BlockScreen({ appLabel, intent, onDismiss }: BlockScreenProps) {
  const [remainingMs, setRemainingMs] = useState(() => FocusPrefs.remainingMs());
  const [progress, setProgress] = useState(() => FocusPrefs.progressLeft());
  const [blocksToday] = useState(() => FocusPrefs.blocksToday());
  const [quote] = useState(() => QUOTES[Math.floor(Math.random() * QUOTES.length)]);

  const [breathing, setBreathing] = useState(false);
  const [breathSec, setBreathSec] = useState(0);
  const [iconError, setIconError] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => {
      if (!FocusPrefs.isActive()) {
        onDismiss();
        return;
      }
      setRemainingMs(FocusPrefs.remainingMs());
      setProgress(FocusPrefs.progressLeft());
    }, 1000);
    return () => window.clearInterval(id);
  }, [onDismiss]);

  useEffect(() => {
    if (!breathing) return;
    const id = window.setInterval(() => {
      setBreathSec((s) => {
        if (s >= 9) {
          setBreathing(false);
          return 0;
        }
        return s + 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathing]);

  let breathPhase: BreathPhase = 'Inhale';
  let breathScale = 1;
  if (breathing) {
    if (breathSec < 4) {
      breathPhase = 'Inhale';
      breathScale = 1.14;
    } else if (breathSec < 6) {
      breathPhase = 'Hold';
      breathScale = 1.14;
    } else {
      breathPhase = 'Exhale';
      breathScale = 0.92;
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="App blocked"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center overflow-y-auto px-6 py-10 text-center"
      style={{
        backgroundColor: 'var(--fl-bg)',
        backgroundImage:
          'radial-gradient(ellipse 70% 50% at 50% 42%, rgba(20, 184, 166, 0.16), transparent 68%)',
        color: 'var(--fl-text)',
      }}
    >
      <div className="flex w-full max-w-md flex-col items-center">
        {iconError ? (
          <div
            className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border"
            style={{
              backgroundColor: 'var(--fl-accent-soft)',
              borderColor: 'var(--fl-accent-soft-border)',
              color: 'var(--fl-accent)',
            }}
          >
            <Lock className="h-6 w-6" />
          </div>
        ) : (
          <img
            src={appIcon}
            alt="Focus Lock app icon"
            referrerPolicy="no-referrer"
            onError={() => setIconError(true)}
            className="mb-5 h-16 w-16 rounded-2xl object-cover"
            style={{
              boxShadow: '0 8px 28px rgba(20, 184, 166, 0.34)',
            }}
          />
        )}

        <h1 className="text-3xl font-bold tracking-tight">Stay focused</h1>
        <p className="mt-2 text-sm leading-relaxed" style={{ color: 'var(--fl-text-muted)' }}>
          {appLabel} is blocked until your session ends.
        </p>

        {intent && (
          <p
            className="mt-4 max-w-sm rounded-full border px-5 py-2 text-sm font-medium"
            style={{
              backgroundColor: 'var(--fl-surface)',
              borderColor: 'var(--fl-border-strong)',
              color: 'var(--fl-text)',
            }}
          >
            Goal: {intent}
          </p>
        )}

        <div
          className="relative my-8 flex h-[244px] w-[244px] items-center justify-center"
          style={{
            transform: `scale(${breathScale})`,
            transition: breathing ? 'transform 1.6s ease-in-out' : 'transform 300ms ease-out',
          }}
        >
          <ProgressRing progress={progress} size={244} strokeWidth={10} pulsing />
          <div className="absolute flex flex-col items-center">
            {breathing ? (
              <>
                <span
                  className="text-2xl font-bold tracking-tight"
                  style={{ color: 'var(--fl-accent)' }}
                >
                  {breathPhase}
                </span>
                <span
                  className="font-mono-tabular mt-1 text-sm"
                  style={{ color: 'var(--fl-text-muted)' }}
                >
                  {10 - breathSec}s
                </span>
              </>
            ) : (
              <>
                <span className="font-mono-tabular text-[44px] font-bold leading-none tracking-tight">
                  {formatDuration(remainingMs)}
                </span>
                <span className="mt-2 text-xs font-medium" style={{ color: 'var(--fl-text-muted)' }}>
                  Remaining
                </span>
              </>
            )}
          </div>
        </div>

        <blockquote
          className="max-w-sm rounded-[20px] border px-5 py-4 text-sm italic leading-relaxed"
          style={{
            backgroundColor: 'var(--fl-surface)',
            borderColor: 'var(--fl-border)',
            color: 'var(--fl-text-muted)',
          }}
        >
          &ldquo;{quote}&rdquo;
        </blockquote>

        <p
          className="tabular-nums mt-4 text-xs font-medium"
          style={{ color: 'var(--fl-accent-soft-text)' }}
        >
          Distractions blocked today: {blocksToday}
        </p>

        <div className="mt-7 flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={() => {
              setBreathSec(0);
              setBreathing((b) => !b);
            }}
            className="fl-press inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full border px-5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: 'var(--fl-surface)',
              borderColor: breathing ? 'var(--fl-accent-soft-border)' : 'var(--fl-border-strong)',
              color: breathing ? 'var(--fl-accent)' : 'var(--fl-text)',
              outlineColor: 'var(--fl-accent)',
            }}
          >
            <Wind className="h-4 w-4" />
            {breathing ? 'Stop breathing' : '10s breath reset'}
          </button>

          <button
            type="button"
            onClick={onDismiss}
            className="fl-btn-accent inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{ outlineColor: 'var(--fl-accent)' }}
          >
            <ArrowLeft className="h-4 w-4" />
            Go to home screen
          </button>
        </div>
      </div>
    </div>
  );
}
