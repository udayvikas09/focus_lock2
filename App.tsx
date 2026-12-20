import {
  BellOff,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Lock,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import appIcon from './assets/images/focus_lock_icon_1797693747050.jpg';
import { BlockScreen } from './components/BlockScreen';
import { CustomAppDialog } from './components/CustomAppDialog';
import { DailyGoalDialog } from './components/DailyGoalDialog';
import { Dialog } from './components/Dialog';
import { FocusHistory } from './components/FocusHistory';
import { FocusProfilesBar } from './components/FocusProfilesBar';
import { ProgressRing } from './components/ProgressRing';
import { ScheduleDialog } from './components/ScheduleDialog';
import { SoundscapeControl } from './components/SoundscapeControl';
import { ThoughtParkingLot } from './components/ThoughtParkingLot';
import { getAppBadge } from './lib/appIcons';
import { INSTALLED_APPS, type AppCategory, type AppEntry } from './lib/apps';
import { FocusNative, isNative, type SyncPayload } from './lib/native';
import { ambientAudio, type SoundscapeMode } from './lib/audio';
import { BillingManager } from './lib/billing';
import {
  FocusPrefs,
  type CustomApp,
  type FocusProfile,
  type ParkedThought,
  type PermissionState,
  type Schedule,
  type SessionRecord,
} from './lib/focusPrefs';
import {
  fmtClock,
  fmtDays,
  fmtMinutes,
  fmtTimeFromMs,
  formatDuration,
  timeOfDayGreeting,
} from './lib/format';

interface ConfirmStartState {
  minutes: number;
  selectedPackages: string[];
}

interface PermInfo {
  key: keyof PermissionState;
  title: string;
  subtitle: string;
  explanation: string;
}

const PERMISSIONS: PermInfo[] = [
  {
    key: 'accessibility',
    title: 'App blocker',
    subtitle: 'Covers blocked apps and guards settings',
    explanation:
      'This turns on the Focus Lock accessibility service so it can block your chosen apps and guard the settings screens. Android will open its settings page: switch Focus Lock on, then come back.',
  },
  {
    key: 'notifications',
    title: 'Notification blocker',
    subtitle: 'Silences alerts except calls and alarms',
    explanation:
      'This gives Focus Lock notification access so it can silence incoming notifications during a lock (calls and alarms still come through). Android will open its settings page: switch Focus Lock on, then come back.',
  },
  {
    key: 'deviceAdmin',
    title: 'Uninstall protection',
    subtitle: 'Prevents removal during an active lock',
    explanation:
      'This makes Focus Lock a device administrator, so Android hides its Uninstall button while it is protecting you. Tap Activate on the next screen.',
  },
];

const CATEGORY_LABELS: Record<AppCategory, string> = {
  social: 'Social',
  game: 'Game',
  video: 'Video',
  other: 'Utility',
};

const DURATION_PRESETS = [15, 30, 60, 120] as const;

function PermIcon({ permKey }: { permKey: keyof PermissionState }) {
  if (permKey === 'accessibility') return <Smartphone className="h-4 w-4" />;
  if (permKey === 'notifications') return <BellOff className="h-4 w-4" />;
  return <ShieldCheck className="h-4 w-4" />;
}

export function App() {
  const [, setTick] = useState(0);
  const [minutesInput, setMinutesInput] = useState('30');
  const [intentInput, setIntentInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSet, setSelectedSet] = useState<Set<string>>(() => new Set(FocusPrefs.blocked()));
  const [perms, setPerms] = useState<PermissionState>(() => FocusPrefs.permissions());
  const [schedules, setSchedules] = useState<Schedule[]>(() => FocusPrefs.schedules());
  const [history, setHistory] = useState<SessionRecord[]>(() => FocusPrefs.history());
  const [profiles, setProfiles] = useState<FocusProfile[]>(() => FocusPrefs.allProfiles());
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);
  const [thoughts, setThoughts] = useState<ParkedThought[]>(() => FocusPrefs.thoughts());
  const [customApps, setCustomApps] = useState<CustomApp[]>(() => FocusPrefs.customApps());
  const [nativeApps, setNativeApps] = useState<AppEntry[] | null>(null);
  const [dailyGoalMin, setDailyGoalMin] = useState<number>(() => FocusPrefs.dailyGoalMinutes());
  const [soundMode, setSoundMode] = useState<SoundscapeMode>('off');
  const [soundVolume, setSoundVolume] = useState(0.35);

  const [blockedAppLabel, setBlockedAppLabel] = useState<string | null>(null);
  const [confirmStart, setConfirmStart] = useState<ConfirmStartState | null>(null);
  const [premiumDialogMsg, setPremiumDialogMsg] = useState<string | null>(null);
  const [showScheduleDialog, setShowScheduleDialog] = useState(false);
  const [showCustomAppDialog, setShowCustomAppDialog] = useState(false);
  const [showGoalDialog, setShowGoalDialog] = useState(false);
  const [permPrompt, setPermPrompt] = useState<PermInfo | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [appIconError, setAppIconError] = useState(false);

  const lastBlockMsRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 4000);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => {
      window.clearInterval(id);
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      ambientAudio.setMode('off');
    };
  }, []);

  const handleSoundModeChange = (mode: SoundscapeMode) => {
    setSoundMode(mode);
    ambientAudio.setMode(mode);
  };

  const handleSoundVolumeChange = (volume: number) => {
    setSoundVolume(volume);
    ambientAudio.setVolume(volume);
  };

  const active = FocusPrefs.isActive();
  const activeIntent = FocusPrefs.activeIntent();
  const premium = FocusPrefs.isPremium();
  const endTime = FocusPrefs.endTime();
  const remainingMs = FocusPrefs.remainingMs();
  const progress = FocusPrefs.progressLeft();
  const focusTodayMin = FocusPrefs.focusMinutesToday();
  const goalProgress = Math.min(1, focusTodayMin / dailyGoalMin);
  const enabledPermCount =
    Number(perms.accessibility) + Number(perms.notifications) + Number(perms.deviceAdmin);
  const allPermsOn = enabledPermCount === 3;

  const allApps = useMemo<AppEntry[]>(
    () => (isNative ? (nativeApps ?? []) : [...customApps, ...INSTALLED_APPS]),
    [customApps, nativeApps],
  );
  const customPkgSet = useMemo(
    () => new Set(customApps.map((a) => a.packageName)),
    [customApps],
  );

  const sortedApps = useMemo(() => {
    const initialBlocked = selectedSet;
    return [...allApps].sort((a, b) => {
      const aSel = initialBlocked.has(a.packageName) ? 1 : 0;
      const bSel = initialBlocked.has(b.packageName) ? 1 : 0;
      if (aSel !== bSel) return bSel - aSel;
      return a.label.toLowerCase().localeCompare(b.label.toLowerCase());
    });
    // Sort on mount / lock state / custom app addition so grid tiles don't jump mid-tap
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, customApps, nativeApps]);

  const filteredApps = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedApps;
    return sortedApps.filter(
      (app) =>
        app.label.toLowerCase().includes(q) ||
        CATEGORY_LABELS[app.category].toLowerCase().includes(q),
    );
  }, [searchQuery, sortedApps]);

  const persistSelection = useCallback((next: Set<string>) => {
    setSelectedSet(next);
    FocusPrefs.saveSelection(Array.from(next));
  }, []);

  // ---------------- Android bridge ----------------
  /** Pushes the lock settings to the native blocker, which keeps enforcing them in the background. */
  const syncNative = useCallback(() => {
    if (!isNative) return;
    const payload: SyncPayload = {
      endMs: FocusPrefs.manualEnd(),
      totalMs: FocusPrefs.totalMs(),
      packages: FocusPrefs.blocked(),
      schedules: FocusPrefs.schedulesRaw(),
      intent: FocusPrefs.activeIntent(),
    };
    FocusNative.sync(payload).catch(() => {});
  }, []);

  // Keep the native blocker up to date when the selection or schedules change
  useEffect(() => {
    syncNative();
  }, [selectedSet, schedules, syncNative]);

  // Real list of installed apps, with their real icons
  useEffect(() => {
    if (!isNative) return;
    const catalog = new Map(INSTALLED_APPS.map((a) => [a.packageName, a.category]));
    FocusNative.getInstalledApps()
      .then((r) =>
        setNativeApps(
          r.apps.map((a) => ({
            ...a,
            // Some apps don't declare a category: fall back to our own list
            category: a.category === 'other' ? (catalog.get(a.packageName) ?? 'other') : a.category,
          })),
        ),
      )
      .catch(() => setNativeApps([]));
  }, []);

  // Real permission status and blocked-attempt count, refreshed while the app is open
  useEffect(() => {
    if (!isNative) return;
    let cancelled = false;
    const refresh = async () => {
      try {
        const p = await FocusNative.getPermissions();
        if (cancelled) return;
        setPerms((prev) =>
          prev.accessibility === p.accessibility &&
          prev.notifications === p.notifications &&
          prev.deviceAdmin === p.deviceAdmin
            ? prev
            : {
                accessibility: Boolean(p.accessibility),
                notifications: Boolean(p.notifications),
                deviceAdmin: Boolean(p.deviceAdmin),
              },
        );
        const st = await FocusNative.getStats();
        if (!cancelled) FocusPrefs.setBlocksToday(st.blocksToday);
      } catch {
        /* the native side isn't ready yet; try again on the next tick */
      }
    };
    void refresh();
    const id = window.setInterval(() => void refresh(), 2000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      cancelled = true;
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  // Google Play subscription status and prices
  useEffect(() => {
    if (!isNative) return;
    let removed = false;
    let handle: { remove: () => Promise<void> } | undefined;
    FocusNative.getBilling()
      .then((state) => BillingManager.applyState(state))
      .catch(() => {});
    FocusNative.addListener('billing', (state) => BillingManager.applyState(state))
      .then((h) => {
        if (removed) void h.remove();
        else handle = h;
      })
      .catch(() => {});
    return () => {
      removed = true;
      void handle?.remove();
    };
  }, []);

  const toggleApp = (packageName: string) => {
    if (active) return;
    setActiveProfileId(null);
    const next = new Set(selectedSet);
    if (next.has(packageName)) next.delete(packageName);
    else next.add(packageName);
    persistSelection(next);
  };

  const quickPick = (name: string, category: AppCategory) => {
    if (active) return;
    setActiveProfileId(null);
    const next = new Set(selectedSet);
    let count = 0;
    for (const app of allApps) {
      if (app.category === category) {
        next.add(app.packageName);
        count++;
      }
    }
    if (count === 0) {
      showToast(`No ${name} apps found. Tick them below.`);
    } else {
      persistSelection(next);
    }
  };

  const handleApplyProfile = (profile: FocusProfile) => {
    if (active) return;
    setMinutesInput(String(profile.minutes));
    persistSelection(new Set(profile.packages));
    setSoundMode(profile.soundMode);
    ambientAudio.setMode(profile.soundMode);
    setActiveProfileId(profile.id);
    showToast(`Applied "${profile.name}" profile.`);
  };

  const handleSaveCurrentProfile = (name: string) => {
    const minutes = Math.max(1, Number.parseInt(minutesInput.trim(), 10) || 30);
    const created = FocusPrefs.saveProfile({
      name,
      minutes,
      packages: Array.from(selectedSet),
      soundMode,
    });
    setProfiles(FocusPrefs.allProfiles());
    setActiveProfileId(created.id);
    showToast(`Saved "${name}" profile.`);
  };

  const handleRemoveProfile = (id: string) => {
    FocusPrefs.removeProfile(id);
    setProfiles(FocusPrefs.allProfiles());
    if (activeProfileId === id) setActiveProfileId(null);
  };

  const handleAddCustomApp = (label: string, category: AppCategory) => {
    const added = FocusPrefs.addCustomApp(label, category);
    setCustomApps(FocusPrefs.customApps());
    const next = new Set(selectedSet);
    next.add(added.packageName);
    persistSelection(next);
    setShowCustomAppDialog(false);
    showToast(`Added "${added.label}" to your blocklist.`);
  };

  const handleRemoveCustomApp = (packageName: string, label: string) => {
    setCustomApps(FocusPrefs.removeCustomApp(packageName));
    if (selectedSet.has(packageName)) {
      const next = new Set(selectedSet);
      next.delete(packageName);
      persistSelection(next);
    }
    showToast(`Removed "${label}".`);
  };

  const handleSaveDailyGoal = (minutes: number) => {
    FocusPrefs.setDailyGoalMinutes(minutes);
    setDailyGoalMin(minutes);
    setShowGoalDialog(false);
    showToast(`Daily goal set to ${fmtMinutes(minutes)}.`);
  };

  const handleAddThought = (text: string) => {
    setThoughts(FocusPrefs.addThought(text));
  };

  const handleToggleThought = (id: string) => {
    setThoughts(FocusPrefs.toggleThought(id));
  };

  const handleRemoveThought = (id: string) => {
    setThoughts(FocusPrefs.removeThought(id));
  };

  const handleClearDoneThoughts = () => {
    setThoughts(FocusPrefs.clearCompletedThoughts());
  };

  const clearSelection = () => {
    if (active) return;
    setActiveProfileId(null);
    persistSelection(new Set());
  };

  const enablePermission = (key: keyof PermissionState) => {
    if (isNative) {
      // Opens the real Android settings screen; the status refreshes when you come back
      FocusNative.openPermission({ key }).catch(() => showToast('Could not open Android settings.'));
      setPermPrompt(null);
      return;
    }
    FocusPrefs.setPermission(key, true);
    setPerms(FocusPrefs.permissions());
    setPermPrompt(null);
  };

  const onPremiumClicked = async (plan: string) => {
    if (!(await BillingManager.launchPurchase(plan))) {
      showToast('Subscriptions work only in the version installed from Google Play.');
    }
  };

  const stepMinutes = (delta: number) => {
    setActiveProfileId(null);
    const current = Number.parseInt(minutesInput.trim(), 10);
    const base = Number.isNaN(current) ? 30 : current;
    const next = Math.max(1, Math.min(480, base + delta));
    setMinutesInput(String(next));
  };

  const handleStartClick = () => {
    if (!allPermsOn) {
      showToast('Turn on all three permissions first.');
      return;
    }
    const minutes = Number.parseInt(minutesInput.trim(), 10);
    if (Number.isNaN(minutes) || minutes < 1) {
      showToast('Enter a number of minutes (1 or more).');
      return;
    }
    if (minutes > FocusPrefs.FREE_LIMIT_MINUTES && !premium) {
      setPremiumDialogMsg(
        `Free sessions can be up to ${FocusPrefs.FREE_LIMIT_MINUTES} minutes. Subscribe for longer sessions.`,
      );
      return;
    }
    if (selectedSet.size === 0) {
      showToast('Pick at least one app to block.');
      return;
    }
    setConfirmStart({ minutes, selectedPackages: Array.from(selectedSet) });
  };

  const handleConfirmLock = () => {
    if (!confirmStart) return;
    FocusPrefs.start(confirmStart.minutes, confirmStart.selectedPackages, intentInput);
    syncNative();
    setHistory(FocusPrefs.history());
    setIntentInput('');
    setConfirmStart(null);
    setTick((t) => t + 1);
  };

  const handleClearHistory = () => {
    FocusPrefs.clearHistory();
    setHistory([]);
    showToast('Session history cleared.');
  };

  const handleAddScheduleClick = () => {
    if (!premium) {
      setPremiumDialogMsg('Daily schedules are a Premium feature.');
      return;
    }
    setShowScheduleDialog(true);
  };

  const handleSaveSchedule = (schedule: Schedule) => {
    FocusPrefs.addSchedule(schedule);
    setSchedules(FocusPrefs.schedules());
    setShowScheduleDialog(false);
    showToast('Saved. It locks the apps you have ticked.');
  };

  const handleRemoveSchedule = (index: number) => {
    FocusPrefs.removeSchedule(index);
    setSchedules(FocusPrefs.schedules());
  };

  const handleTestBlockedApp = (packageName: string, label: string) => {
    if (isNative) return; // on Android the real blocker covers the app
    if (!active || !selectedSet.has(packageName)) return;
    const now = Date.now();
    if (now - lastBlockMsRef.current > 5000) {
      FocusPrefs.addBlock();
    }
    lastBlockMsRef.current = now;
    setTick((t) => t + 1);
    setBlockedAppLabel(label);
  };

  const monthlyPrice = BillingManager.priceText(BillingManager.PLAN_MONTHLY);
  const yearlyPrice = BillingManager.priceText(BillingManager.PLAN_YEARLY);

  const parsedMinutes = Number.parseInt(minutesInput.trim(), 10);
  const activePresetIdx = DURATION_PRESETS.indexOf(
    parsedMinutes as (typeof DURATION_PRESETS)[number],
  );

  return (
    <div className="min-h-screen" style={{ color: 'var(--fl-text)' }}>
      {/* ---------- Subtle Header ---------- */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'rgba(11, 16, 32, 0.78)',
          borderColor: 'var(--fl-border)',
        }}
      >
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {appIconError ? (
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                style={{
                  backgroundImage: 'var(--fl-accent-gradient)',
                  color: 'var(--fl-on-accent)',
                  boxShadow: '0 4px 14px rgba(20, 184, 166, 0.3)',
                }}
              >
                <Lock className="h-4 w-4 stroke-[2.5]" />
              </div>
            ) : (
              <img
                src={appIcon}
                alt="Focus Lock app icon"
                referrerPolicy="no-referrer"
                onError={() => setAppIconError(true)}
                className="h-10 w-10 shrink-0 rounded-xl object-cover"
                style={{
                  boxShadow: '0 4px 16px rgba(20, 184, 166, 0.28)',
                }}
              />
            )}
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium" style={{ color: 'var(--fl-text-muted)' }}>
                {timeOfDayGreeting()}
              </p>
              <h1 className="truncate text-base font-bold leading-tight tracking-tight">
                Focus Lock
              </h1>
            </div>
          </div>

          <span
            className="shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-[11px] font-bold tracking-wider"
            style={
              premium
                ? {
                    background: 'rgba(251, 191, 36, 0.14)',
                    borderColor: 'rgba(251, 191, 36, 0.4)',
                    color: 'var(--fl-gold-text)',
                  }
                : {
                    backgroundColor: 'var(--fl-accent-soft)',
                    borderColor: 'var(--fl-accent-soft-border)',
                    color: 'var(--fl-accent-soft-text)',
                  }
            }
          >
            {premium ? 'PREMIUM' : 'FREE'}
          </span>
        </div>
      </header>

      <main
        className={`mx-auto max-w-5xl space-y-5 px-4 pt-5 sm:px-6 sm:pt-7 ${
          active ? 'pb-14' : 'pb-32'
        }`}
      >
        {/* ---------- 1. Hero Card with Circular Progress Ring ---------- */}
        <section
          className="relative overflow-hidden rounded-[26px] border px-5 py-8 text-center sm:px-8 sm:py-11"
          style={{
            borderColor: 'rgba(255, 255, 255, 0.1)',
            background:
              'linear-gradient(155deg, rgba(24, 38, 68, 0.92) 0%, rgba(18, 26, 46, 0.94) 50%, rgba(12, 32, 42, 0.95) 100%)',
            boxShadow: 'var(--fl-glow-hero)',
          }}
        >
          {/* Decorative layered aurora orbs */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-28 left-1/2 h-72 w-96 -translate-x-1/2 rounded-full blur-3xl"
            style={{ backgroundColor: 'rgba(20, 184, 166, 0.24)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 right-8 h-52 w-52 rounded-full blur-3xl"
            style={{ backgroundColor: 'rgba(52, 211, 153, 0.12)' }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-16 top-10 h-44 w-44 rounded-full blur-3xl"
            style={{ backgroundColor: 'rgba(56, 189, 248, 0.1)' }}
          />

          <div className="relative flex flex-col items-center">
            <h2 className="text-[28px] font-extrabold tracking-tight sm:text-[34px]">
              {active ? 'Locked' : allPermsOn ? 'Ready to focus' : 'Almost ready'}
            </h2>
            <p
              className="mt-1.5 max-w-md text-sm"
              style={{ color: 'var(--fl-text-muted)' }}
            >
              {active
                ? `Locked until ${fmtTimeFromMs(endTime)}`
                : allPermsOn
                  ? 'Pick your apps and session length, then start.'
                  : 'Turn on the permissions below first.'}
            </p>

            {active && activeIntent && (
              <p
                className="mt-3 max-w-md rounded-full border px-4 py-1.5 text-xs font-medium"
                style={{
                  backgroundColor: 'var(--fl-accent-soft)',
                  borderColor: 'var(--fl-accent-soft-border)',
                  color: 'var(--fl-accent-soft-text)',
                }}
              >
                Goal: {activeIntent}
              </p>
            )}

            <div className="relative mt-7 flex items-center justify-center">
              <ProgressRing
                progress={active ? progress : Math.max(0.03, goalProgress)}
                size={252}
                strokeWidth={11}
                pulsing={active}
              />
              <div className="absolute flex flex-col items-center px-4">
                {active ? (
                  <>
                    <span className="font-mono-tabular text-[44px] font-bold leading-none tracking-tight">
                      {formatDuration(remainingMs)}
                    </span>
                    <span
                      className="mt-2 text-xs font-medium"
                      style={{ color: 'var(--fl-accent-soft-text)' }}
                    >
                      Time left
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-mono-tabular text-[38px] font-bold leading-none tracking-tight">
                      {fmtMinutes(focusTodayMin)}
                    </span>
                    <span
                      className="mt-2 text-xs font-medium"
                      style={{ color: 'var(--fl-text-muted)' }}
                    >
                      of {fmtMinutes(dailyGoalMin)} today
                    </span>
                  </>
                )}
              </div>
            </div>

            {active && (
              <>
                <div
                  className="mt-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-medium"
                  style={{ color: 'var(--fl-text-muted)' }}
                >
                  <span className="tabular-nums">{selectedSet.size} apps blocked</span>
                  <span aria-hidden="true">·</span>
                  <span>Notifications silenced</span>
                </div>

                <div
                  className="mt-7 flex w-full flex-col items-center gap-6 border-t pt-6"
                  style={{ borderColor: 'var(--fl-border)' }}
                >
                  <SoundscapeControl
                    compact
                    mode={soundMode}
                    volume={soundVolume}
                    onModeChange={handleSoundModeChange}
                    onVolumeChange={handleSoundVolumeChange}
                  />
                  <div
                    className="w-full border-t pt-6"
                    style={{ borderColor: 'var(--fl-border)' }}
                  >
                    <div className="flex justify-center">
                      <ThoughtParkingLot
                        compact
                        thoughts={thoughts}
                        onAdd={handleAddThought}
                        onToggle={handleToggleThought}
                        onRemove={handleRemoveThought}
                        onClearDone={handleClearDoneThoughts}
                      />
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>

        {/* ---------- 2. Row of 3 Stat Tiles ---------- */}
        <section
          aria-label="Today's statistics"
          className="grid grid-cols-3 gap-3 sm:gap-4"
        >
          <button
            type="button"
            onClick={() => setShowGoalDialog(true)}
            aria-label="Edit daily focus goal"
            className="fl-card fl-card-interactive fl-press group relative flex min-h-[118px] flex-col items-start justify-between overflow-hidden rounded-[22px] p-4 text-left hover:border-[var(--fl-accent-soft-border)] sm:p-5"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl"
              style={{ backgroundColor: 'rgba(52, 211, 153, 0.16)' }}
            />
            <div className="relative flex w-full items-center justify-between gap-2">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  backgroundColor: 'var(--fl-accent-soft)',
                  borderColor: 'var(--fl-accent-soft-border)',
                  color: 'var(--fl-accent)',
                }}
              >
                <Clock className="h-4 w-4" />
              </span>
              <span
                className="font-mono-tabular hidden text-[11px] font-medium sm:inline"
                style={{ color: 'var(--fl-text-subtle)' }}
              >
                Goal {fmtMinutes(dailyGoalMin)}
              </span>
            </div>
            <div className="relative mt-3 w-full">
              <div className="font-mono-tabular text-xl font-bold leading-none tracking-tight sm:text-2xl">
                {fmtMinutes(focusTodayMin)}
              </div>
              <div
                className="mt-1.5 text-[11px] font-medium sm:text-xs"
                style={{ color: 'var(--fl-text-muted)' }}
              >
                Focus today
              </div>
              <div
                className="mt-2 h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: 'rgba(255,255,255,0.08)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${Math.round(goalProgress * 100)}%`,
                    backgroundImage: 'var(--fl-accent-gradient)',
                    boxShadow: '0 0 10px rgba(52, 211, 153, 0.5)',
                  }}
                />
              </div>
            </div>
          </button>

          <div className="fl-card fl-card-interactive relative flex min-h-[118px] flex-col items-start justify-between overflow-hidden rounded-[22px] p-4 sm:p-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl"
              style={{ backgroundColor: 'rgba(251, 191, 36, 0.14)' }}
            />
            <span
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'rgba(251, 191, 36, 0.14)',
                borderColor: 'rgba(251, 191, 36, 0.28)',
                color: '#FBBF24',
              }}
            >
              <Flame className="h-4 w-4" />
            </span>
            <div className="relative mt-3">
              <div className="font-mono-tabular text-xl font-bold leading-none tracking-tight sm:text-2xl">
                {FocusPrefs.streak()}
              </div>
              <div
                className="mt-1.5 text-[11px] font-medium sm:text-xs"
                style={{ color: 'var(--fl-text-muted)' }}
              >
                Day streak
              </div>
            </div>
          </div>

          <div className="fl-card fl-card-interactive relative flex min-h-[118px] flex-col items-start justify-between overflow-hidden rounded-[22px] p-4 sm:p-5">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl"
              style={{ backgroundColor: 'rgba(56, 189, 248, 0.14)' }}
            />
            <span
              className="relative flex h-9 w-9 items-center justify-center rounded-xl border"
              style={{
                backgroundColor: 'rgba(56, 189, 248, 0.14)',
                borderColor: 'rgba(56, 189, 248, 0.28)',
                color: '#38BDF8',
              }}
            >
              <ShieldOff className="h-4 w-4" />
            </span>
            <div className="relative mt-3">
              <div className="font-mono-tabular text-xl font-bold leading-none tracking-tight sm:text-2xl">
                {FocusPrefs.blocksToday()}
              </div>
              <div
                className="mt-1.5 text-[11px] font-medium sm:text-xs"
                style={{ color: 'var(--fl-text-muted)' }}
              >
                Distractions blocked
              </div>
            </div>
          </div>
        </section>

        {/* ---------- 8. Set up (one time) — Collapses when all 3 are on ---------- */}
        {!active && !allPermsOn && (
          <section className="fl-card overflow-hidden rounded-[24px]">
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b px-5 py-4 sm:px-6"
              style={{ borderColor: 'var(--fl-border)' }}
            >
              <div>
                <h2 className="text-[22px] font-bold tracking-tight">Set up (one time)</h2>
                <p
                  className="mt-0.5 text-xs"
                  style={{ color: 'var(--fl-text-muted)' }}
                >
                  Turn on all three so blocking works and the app can&apos;t be removed.
                </p>
              </div>
              <span
                className="font-mono-tabular rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--fl-accent-soft)',
                  color: 'var(--fl-accent-soft-text)',
                }}
              >
                {enabledPermCount}/3
              </span>
            </div>

            <div>
              {PERMISSIONS.map((perm) => {
                const isOn = perms[perm.key];
                return (
                  <div
                    key={perm.key}
                    className="flex min-h-[68px] items-center justify-between gap-4 border-b px-5 py-3.5 last:border-b-0 sm:px-6"
                    style={{ borderColor: 'var(--fl-border)' }}
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border"
                        style={
                          isOn
                            ? {
                                backgroundColor: 'var(--fl-accent-soft)',
                                borderColor: 'var(--fl-accent-soft-border)',
                                color: 'var(--fl-accent)',
                              }
                            : {
                                backgroundColor: 'rgba(255,255,255,0.04)',
                                borderColor: 'var(--fl-border)',
                                color: 'var(--fl-text-muted)',
                              }
                        }
                      >
                        <PermIcon permKey={perm.key} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold">{perm.title}</div>
                        <div
                          className="text-xs"
                          style={{ color: 'var(--fl-text-muted)' }}
                        >
                          {isOn ? 'Enabled' : perm.subtitle}
                        </div>
                      </div>
                    </div>

                    {isOn ? (
                      <span
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 px-2 text-xs font-semibold"
                        style={{ color: 'var(--fl-accent)' }}
                      >
                        <CheckCircle2 className="h-5 w-5" />
                        On
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setPermPrompt(perm)}
                        className="fl-press min-h-[48px] shrink-0 whitespace-nowrap rounded-full border px-5 text-xs font-semibold hover:border-[var(--fl-accent-soft-border)] hover:bg-[var(--fl-accent-soft)] focus-visible:outline-2 focus-visible:outline-offset-2"
                        style={{
                          borderColor: 'var(--fl-border-strong)',
                          color: 'var(--fl-text)',
                          outlineColor: 'var(--fl-accent)',
                        }}
                      >
                        Enable
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* ---------- 4. Quick Profiles Horizontal Chips ---------- */}
        {!active && (
          <FocusProfilesBar
            profiles={profiles}
            activeProfileId={activeProfileId}
            onApply={handleApplyProfile}
            onSaveCurrent={handleSaveCurrentProfile}
            onRemove={handleRemoveProfile}
          />
        )}

        {/* ---------- 3. Session Length Card with Sliding Pill & Steppers ---------- */}
        {!active && (
          <section className="fl-card rounded-[24px] p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[22px] font-bold tracking-tight">Session length</h2>
              <span
                className="text-xs font-medium"
                style={{ color: 'var(--fl-text-muted)' }}
              >
                {premium
                  ? 'Unlimited'
                  : `Up to ${FocusPrefs.FREE_LIMIT_MINUTES}m on Free`}
              </span>
            </div>

            {/* Segmented pill control with sliding emerald-teal pill */}
            <div
              className="relative mt-4 grid grid-cols-4 rounded-full border p-1"
              style={{
                backgroundColor: 'var(--fl-surface-subtle)',
                borderColor: 'var(--fl-border)',
              }}
            >
              {activePresetIdx !== -1 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1 top-1 rounded-full transition-transform duration-300 ease-out"
                  style={{
                    width: 'calc(25% - 2px)',
                    left: '4px',
                    transform: `translateX(${activePresetIdx * 100}%)`,
                    backgroundImage: 'var(--fl-accent-gradient)',
                    boxShadow: '0 4px 16px rgba(20, 184, 166, 0.35)',
                  }}
                />
              )}
              {DURATION_PRESETS.map((m) => {
                const label = m < 60 ? `${m}m` : `${m / 60}h`;
                const isSelected = parsedMinutes === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setActiveProfileId(null);
                      setMinutesInput(String(m));
                    }}
                    className="fl-press font-mono-tabular relative z-10 min-h-[48px] rounded-full text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{
                      color: isSelected ? 'var(--fl-on-accent)' : 'var(--fl-text-muted)',
                      outlineColor: 'var(--fl-accent)',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>

            {/* Custom minutes input with - / + steppers */}
            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div
                className="flex min-h-[56px] items-center justify-between gap-2 rounded-full border px-2"
                style={{
                  backgroundColor: 'var(--fl-surface-subtle)',
                  borderColor: 'var(--fl-border-strong)',
                }}
              >
                <button
                  type="button"
                  onClick={() => stepMinutes(-5)}
                  aria-label="Decrease duration by 5 minutes"
                  className="fl-press flex h-12 w-12 shrink-0 items-center justify-center rounded-full hover:bg-[var(--fl-surface-elevated)]"
                  style={{ color: 'var(--fl-text)' }}
                >
                  <Minus className="h-4 w-4" />
                </button>
                <label className="flex flex-1 items-center justify-center gap-1.5">
                  <span className="sr-only">Custom minutes</span>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={minutesInput}
                    onChange={(e) => {
                      setActiveProfileId(null);
                      setMinutesInput(e.target.value);
                    }}
                    placeholder="30"
                    className="font-mono-tabular w-16 bg-transparent text-center text-lg font-bold outline-none"
                    style={{ color: 'var(--fl-text)' }}
                  />
                  <span className="text-xs font-medium" style={{ color: 'var(--fl-text-muted)' }}>
                    min
                  </span>
                </label>
                <button
                  type="button"
                  onClick={() => stepMinutes(5)}
                  aria-label="Increase duration by 5 minutes"
                  className="fl-press flex h-12 w-12 shrink-0 items-center justify-center rounded-full hover:bg-[var(--fl-surface-elevated)]"
                  style={{ color: 'var(--fl-text)' }}
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <label className="block">
                <span className="sr-only">Focus intention (optional)</span>
                <input
                  type="text"
                  maxLength={80}
                  value={intentInput}
                  onChange={(e) => setIntentInput(e.target.value)}
                  placeholder="Focus intention (optional)"
                  className="min-h-[56px] w-full rounded-full border px-5 text-sm outline-none transition-colors placeholder:text-[var(--fl-text-subtle)] focus:border-[var(--fl-accent)]"
                  style={{
                    borderColor: 'var(--fl-border-strong)',
                    backgroundColor: 'var(--fl-surface-subtle)',
                    color: 'var(--fl-text)',
                  }}
                />
              </label>
            </div>
          </section>
        )}

        {/* ---------- 5. Apps to Block — Icon Grid with Tick Overlays ---------- */}
        <section className="fl-card overflow-hidden rounded-[24px]">
          <div
            className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-6"
            style={{ borderColor: 'var(--fl-border)' }}
          >
            <div>
              <h2 className="text-[22px] font-bold tracking-tight">Apps to block</h2>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--fl-text-muted)' }}>
                {active
                  ? 'Tap a blocked app below to preview the block screen.'
                  : 'All notifications are silenced automatically.'}
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <span
                className="font-mono-tabular rounded-full px-3 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor:
                    selectedSet.size > 0 ? 'var(--fl-accent-soft)' : 'rgba(255,255,255,0.05)',
                  color:
                    selectedSet.size > 0 ? 'var(--fl-accent-soft-text)' : 'var(--fl-text-muted)',
                }}
              >
                {selectedSet.size} selected
              </span>
              {!active && !isNative && (
                <button
                  type="button"
                  onClick={() => setShowCustomAppDialog(true)}
                  className="fl-press inline-flex min-h-[40px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold hover:bg-[var(--fl-surface-elevated)]"
                  style={{
                    borderColor: 'var(--fl-border-strong)',
                    color: 'var(--fl-text)',
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add custom
                </button>
              )}
            </div>
          </div>

          {/* Search & Category Chips */}
          {!active && (
            <div
              className="flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-center sm:px-6"
              style={{
                borderColor: 'var(--fl-border)',
                backgroundColor: 'var(--fl-surface-subtle)',
              }}
            >
              <label
                className="flex min-h-[48px] flex-1 items-center gap-2.5 rounded-full border px-4 transition-colors focus-within:border-[var(--fl-accent)]"
                style={{
                  backgroundColor: 'var(--fl-surface)',
                  borderColor: 'var(--fl-border)',
                }}
              >
                <Search
                  className="h-4 w-4 shrink-0"
                  style={{ color: 'var(--fl-text-subtle)' }}
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search apps"
                  aria-label="Search apps"
                  className="w-full bg-transparent text-sm outline-none placeholder:text-[var(--fl-text-subtle)]"
                  style={{ color: 'var(--fl-text)' }}
                />
              </label>

              <div className="fl-scroll flex items-center gap-2 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => quickPick('Social', 'social')}
                  className="fl-press min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-semibold hover:border-[var(--fl-accent-soft-border)] hover:bg-[var(--fl-accent-soft)]"
                  style={{
                    backgroundColor: 'var(--fl-surface)',
                    borderColor: 'var(--fl-border)',
                    color: 'var(--fl-text)',
                  }}
                >
                  Social
                </button>
                <button
                  type="button"
                  onClick={() => quickPick('Games', 'game')}
                  className="fl-press min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-semibold hover:border-[var(--fl-accent-soft-border)] hover:bg-[var(--fl-accent-soft)]"
                  style={{
                    backgroundColor: 'var(--fl-surface)',
                    borderColor: 'var(--fl-border)',
                    color: 'var(--fl-text)',
                  }}
                >
                  Games
                </button>
                <button
                  type="button"
                  onClick={() => quickPick('Video', 'video')}
                  className="fl-press min-h-[44px] shrink-0 whitespace-nowrap rounded-full border px-4 text-xs font-semibold hover:border-[var(--fl-accent-soft-border)] hover:bg-[var(--fl-accent-soft)]"
                  style={{
                    backgroundColor: 'var(--fl-surface)',
                    borderColor: 'var(--fl-border)',
                    color: 'var(--fl-text)',
                  }}
                >
                  Video
                </button>
                <button
                  type="button"
                  onClick={clearSelection}
                  disabled={selectedSet.size === 0}
                  className="fl-press min-h-[44px] shrink-0 whitespace-nowrap rounded-full px-3.5 text-xs font-semibold hover:bg-[var(--fl-surface)] disabled:opacity-35"
                  style={{ color: 'var(--fl-text-muted)' }}
                >
                  Clear
                </button>
              </div>
            </div>
          )}

          {/* Icon Grid */}
          <div className="fl-scroll max-h-[480px] overflow-y-auto p-4 sm:p-6">
            {filteredApps.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div
                  className="mb-3 flex h-12 w-12 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    color: 'var(--fl-text-muted)',
                  }}
                >
                  <Search className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold">No apps found</p>
                <p className="mt-1 text-xs" style={{ color: 'var(--fl-text-muted)' }}>
                  No apps match &ldquo;{searchQuery}&rdquo;.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 md:grid-cols-5">
                {filteredApps.map((app) => {
                  const checked = selectedSet.has(app.packageName);
                  const badge = getAppBadge(app.packageName, app.label, app.category);
                  const isCustom = customPkgSet.has(app.packageName);

                  return (
                    <div key={app.packageName} className="relative">
                      <button
                        type="button"
                        onClick={() =>
                          active
                            ? handleTestBlockedApp(app.packageName, app.label)
                            : toggleApp(app.packageName)
                        }
                        disabled={active && !checked}
                        aria-pressed={!active ? checked : undefined}
                        className="fl-press fl-card-interactive group flex min-h-[114px] w-full flex-col items-center justify-center rounded-[22px] border p-3 text-center focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-35"
                        style={
                          checked
                            ? {
                                background:
                                  'linear-gradient(160deg, rgba(52, 211, 153, 0.16) 0%, rgba(20, 184, 166, 0.08) 100%)',
                                borderColor: 'var(--fl-accent-soft-border)',
                                boxShadow:
                                  'inset 0 1px 0 rgba(110, 231, 183, 0.18), 0 8px 22px -8px rgba(20, 184, 166, 0.35)',
                                outlineColor: 'var(--fl-accent)',
                              }
                            : {
                                backgroundColor: 'rgba(13, 20, 38, 0.72)',
                                borderColor: 'var(--fl-border)',
                                outlineColor: 'var(--fl-accent)',
                              }
                        }
                      >
                        <div className="relative">
                          {app.icon ? (
                            <img
                              src={app.icon}
                              alt=""
                              className="h-12 w-12 rounded-2xl object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                          ) : (
                          <span
                            className="flex h-12 w-12 items-center justify-center rounded-2xl text-sm font-bold transition-transform duration-200 group-hover:scale-105"
                            style={{
                              backgroundImage: badge.bg,
                              color: badge.fg,
                              boxShadow: badge.glow,
                            }}
                          >
                            {badge.short}
                          </span>
                          )}
                          {/* Tick overlay */}
                          {checked && (
                            <span
                              className="fl-pop-in absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full shadow-md"
                              style={{
                                backgroundImage: 'var(--fl-accent-gradient)',
                                color: 'var(--fl-on-accent)',
                                border: '2px solid var(--fl-surface)',
                              }}
                            >
                              <Check className="h-3 w-3 stroke-[3]" />
                            </span>
                          )}
                        </div>
                        <span className="mt-2.5 w-full truncate text-xs font-semibold">
                          {app.label}
                        </span>
                        <span
                          className="mt-0.5 text-[10px] font-medium"
                          style={{
                            color: checked
                              ? 'var(--fl-accent-soft-text)'
                              : 'var(--fl-text-subtle)',
                          }}
                        >
                          {active && checked ? 'Blocked' : CATEGORY_LABELS[app.category]}
                        </span>
                      </button>

                      {!active && isCustom && (
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomApp(app.packageName, app.label)}
                          aria-label={`Remove custom app ${app.label}`}
                          className="fl-press absolute left-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full border hover:bg-[var(--fl-surface-elevated)]"
                          style={{
                            backgroundColor: 'rgba(11, 16, 32, 0.8)',
                            borderColor: 'var(--fl-border)',
                            color: 'var(--fl-text-muted)',
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* ---------- Ambient Soundscape (idle preview) ---------- */}
        {!active && (
          <SoundscapeControl
            mode={soundMode}
            volume={soundVolume}
            onModeChange={handleSoundModeChange}
            onVolumeChange={handleSoundVolumeChange}
          />
        )}

        {/* ---------- Daily Schedules ---------- */}
        {!active && (
          <section className="fl-card overflow-hidden rounded-[24px]">
            <div
              className="flex items-center justify-between gap-4 border-b px-5 py-4 sm:px-6"
              style={{ borderColor: 'var(--fl-border)' }}
            >
              <div>
                <h2 className="text-[22px] font-bold tracking-tight">Daily schedules</h2>
                <p className="mt-0.5 text-xs" style={{ color: 'var(--fl-text-muted)' }}>
                  Premium: Focus Lock locks itself at the times you choose, with no need to
                  press start.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddScheduleClick}
                className="fl-press inline-flex min-h-[44px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-4 text-xs font-semibold hover:bg-[var(--fl-surface-elevated)]"
                style={{
                  borderColor: 'var(--fl-border-strong)',
                  color: 'var(--fl-text)',
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Add schedule
              </button>
            </div>

            {schedules.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
                <div
                  className="mb-3 flex h-12 w-12 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.05)',
                    color: 'var(--fl-text-muted)',
                  }}
                >
                  <CalendarClock className="h-5 w-5" />
                </div>
                <p className="text-sm font-semibold">No schedules yet</p>
                <p
                  className="mt-1 max-w-xs text-xs leading-relaxed"
                  style={{ color: 'var(--fl-text-muted)' }}
                >
                  Create a repeating lock window to stay focused automatically every day.
                </p>
              </div>
            ) : (
              <div>
                {schedules.map((s, idx) => (
                  <div
                    key={`${s.startMin}-${s.endMin}-${s.days}-${idx}`}
                    className="flex min-h-[64px] items-center justify-between gap-4 border-b px-5 py-3.5 last:border-b-0 sm:px-6"
                    style={{ borderColor: 'var(--fl-border)' }}
                  >
                    <div className="min-w-0">
                      <div className="font-mono-tabular text-base font-bold">
                        {fmtClock(s.startMin)} – {fmtClock(s.endMin)}
                      </div>
                      <div
                        className="mt-0.5 text-xs"
                        style={{ color: 'var(--fl-text-muted)' }}
                      >
                        {fmtDays(s.days)}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSchedule(idx)}
                      aria-label={`Remove schedule ${fmtClock(s.startMin)} to ${fmtClock(s.endMin)}`}
                      className="fl-press inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold hover:bg-[var(--fl-surface-elevated)]"
                      style={{
                        borderColor: 'var(--fl-border)',
                        color: 'var(--fl-text-muted)',
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* ---------- Last 7 days & Recent sessions ---------- */}
        <FocusHistory
          days={FocusPrefs.last7Days()}
          sessions={history}
          onClearHistory={handleClearHistory}
        />

        {/* ---------- Thought Parking Lot (idle review) ---------- */}
        {!active && (
          <ThoughtParkingLot
            thoughts={thoughts}
            onAdd={handleAddThought}
            onToggle={handleToggleThought}
            onRemove={handleRemoveThought}
            onClearDone={handleClearDoneThoughts}
          />
        )}

        {/* ---------- 7. Premium Card with Gold/Amber Gradient Border ---------- */}
        {!active && (
          <section
            className="rounded-[26px] p-[1px]"
            style={{
              backgroundImage: 'var(--fl-gold-gradient)',
              boxShadow: '0 20px 48px -12px rgba(245, 158, 11, 0.2)',
            }}
          >
            <div
              className="relative overflow-hidden rounded-[25px] p-5 sm:p-7"
              style={{
                background:
                  'linear-gradient(150deg, #1b243f 0%, #121a2e 60%, #1f1a15 100%)',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full blur-3xl"
                style={{ backgroundColor: 'rgba(251, 191, 36, 0.14)' }}
              />
              <div className="relative flex items-start gap-3.5">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border"
                  style={{
                    background:
                      'linear-gradient(135deg, rgba(251,191,36,0.24), rgba(217,119,6,0.14))',
                    borderColor: 'rgba(251, 191, 36, 0.35)',
                    color: '#FCD34D',
                    boxShadow: '0 8px 20px -6px rgba(245, 158, 11, 0.38)',
                  }}
                >
                  <Crown className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-[22px] font-bold tracking-tight">
                    {premium ? 'Premium is active' : 'Go Premium'}
                  </h2>
                  <p
                    className="mt-1 text-sm leading-relaxed"
                    style={{ color: 'var(--fl-text-muted)' }}
                  >
                    {premium
                      ? 'Unlimited session length and daily schedules. Thank you for supporting Focus Lock.'
                      : `Sessions longer than ${FocusPrefs.FREE_LIMIT_MINUTES} minutes and daily schedules. Cancel any time in Google Play.`}
                  </p>
                </div>
              </div>

              {!premium && (
                <div className="mt-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {/* Yearly plan with Best value badge */}
                  <div
                    className="relative flex flex-col justify-between gap-5 rounded-[20px] border p-5"
                    style={{
                      background:
                        'linear-gradient(150deg, rgba(251, 191, 36, 0.1) 0%, rgba(20, 184, 166, 0.06) 100%)',
                      borderColor: 'rgba(251, 191, 36, 0.38)',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold">Yearly</span>
                        <span
                          className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                          style={{
                            background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                            color: '#1A1202',
                          }}
                        >
                          Best value
                        </span>
                      </div>
                      <div className="font-mono-tabular mt-2.5 text-3xl font-bold tracking-tight">
                        {yearlyPrice}
                        <span
                          className="ml-1.5 font-sans text-xs font-medium"
                          style={{ color: 'var(--fl-text-muted)' }}
                        >
                          / year
                        </span>
                      </div>
                      <p
                        className="mt-1 text-xs font-semibold"
                        style={{ color: 'var(--fl-gold-text)' }}
                      >
                        Save &#8377;400 every year
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPremiumClicked(BillingManager.PLAN_YEARLY)}
                      className="fl-press min-h-[48px] w-full rounded-full px-5 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{
                        background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                        color: '#1A1202',
                        boxShadow: '0 8px 24px rgba(245, 158, 11, 0.25)',
                        outlineColor: '#FBBF24',
                      }}
                    >
                      Yearly: {yearlyPrice} / year (save &#8377;400)
                    </button>
                  </div>

                  {/* Monthly plan */}
                  <div
                    className="flex flex-col justify-between gap-5 rounded-[20px] border p-5"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.03)',
                      borderColor: 'var(--fl-border)',
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-bold">Monthly</span>
                        <span
                          className="text-xs font-medium"
                          style={{ color: 'var(--fl-text-subtle)' }}
                        >
                          Flexible billing
                        </span>
                      </div>
                      <div className="font-mono-tabular mt-2.5 text-3xl font-bold tracking-tight">
                        {monthlyPrice}
                        <span
                          className="ml-1.5 font-sans text-xs font-medium"
                          style={{ color: 'var(--fl-text-muted)' }}
                        >
                          / month
                        </span>
                      </div>
                      <p
                        className="mt-1 text-xs"
                        style={{ color: 'var(--fl-text-muted)' }}
                      >
                        Cancel anytime
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPremiumClicked(BillingManager.PLAN_MONTHLY)}
                      className="fl-press min-h-[48px] w-full rounded-full border px-5 text-sm font-semibold hover:bg-[var(--fl-surface-elevated)] focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{
                        borderColor: 'var(--fl-border-strong)',
                        color: 'var(--fl-text)',
                        outlineColor: 'var(--fl-accent)',
                      }}
                    >
                      Monthly: {monthlyPrice} / month
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}
      </main>

      {/* ---------- 6. Pinned Bottom Start Focus Session Pill Button ---------- */}
      {!active && (
        <div
          className="pointer-events-none fixed bottom-0 left-0 right-0 z-30 px-4 pb-5 pt-10 sm:px-6"
          style={{
            background:
              'linear-gradient(to top, rgba(11, 16, 32, 0.96) 45%, rgba(11, 16, 32, 0.72) 78%, transparent 100%)',
          }}
        >
          <div className="pointer-events-auto mx-auto max-w-5xl">
            <button
              type="button"
              onClick={handleStartClick}
              className="fl-btn-accent inline-flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-full px-8 text-base font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ outlineColor: 'var(--fl-accent)' }}
            >
              <Lock className="h-5 w-5 stroke-[2.5]" />
              <span>Start focus session</span>
            </button>
          </div>
        </div>
      )}

      {/* ---------- Dialogs ---------- */}
      {permPrompt && (
        <Dialog title={permPrompt.title} onClose={() => setPermPrompt(null)}>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--fl-text-muted)' }}>
            {permPrompt.explanation}
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPermPrompt(null)}
              className="fl-press min-h-[48px] rounded-full px-5 text-sm font-medium hover:bg-[var(--fl-surface-elevated)]"
              style={{ color: 'var(--fl-text-muted)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => enablePermission(permPrompt.key)}
              className="fl-btn-accent min-h-[48px] rounded-full px-6 text-sm font-semibold"
            >
              Turn on
            </button>
          </div>
        </Dialog>
      )}

      {confirmStart && (
        <Dialog
          title={`Start ${confirmStart.minutes}-minute lock?`}
          onClose={() => setConfirmStart(null)}
        >
          <p className="text-sm leading-relaxed" style={{ color: 'var(--fl-text-muted)' }}>
            There is NO way to stop this early from inside the app.{' '}
            {confirmStart.selectedPackages.length} app(s) will be blocked, notifications
            silenced, and Focus Lock can&apos;t be uninstalled until the timer ends.
          </p>
          <div className="mt-6 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setConfirmStart(null)}
              className="fl-press min-h-[48px] rounded-full px-5 text-sm font-medium hover:bg-[var(--fl-surface-elevated)]"
              style={{ color: 'var(--fl-text-muted)' }}
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmLock}
              className="fl-btn-accent min-h-[48px] rounded-full px-6 text-sm font-semibold"
            >
              Lock it
            </button>
          </div>
        </Dialog>
      )}

      {premiumDialogMsg && (
        <Dialog title="Premium needed" onClose={() => setPremiumDialogMsg(null)}>
          <p className="text-sm leading-relaxed" style={{ color: 'var(--fl-text-muted)' }}>
            {premiumDialogMsg}
          </p>
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setPremiumDialogMsg(null)}
              className="fl-press min-h-[48px] rounded-full px-4 text-sm font-medium hover:bg-[var(--fl-surface-elevated)]"
              style={{ color: 'var(--fl-text-muted)' }}
            >
              Not now
            </button>
            <button
              type="button"
              onClick={() => {
                setPremiumDialogMsg(null);
                onPremiumClicked(BillingManager.PLAN_MONTHLY);
              }}
              className="fl-press min-h-[48px] rounded-full border px-5 text-sm font-semibold hover:bg-[var(--fl-surface-elevated)]"
              style={{
                borderColor: 'var(--fl-border-strong)',
                color: 'var(--fl-text)',
              }}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => {
                setPremiumDialogMsg(null);
                onPremiumClicked(BillingManager.PLAN_YEARLY);
              }}
              className="fl-press min-h-[48px] rounded-full px-5 text-sm font-bold"
              style={{
                background: 'linear-gradient(135deg, #FBBF24 0%, #F59E0B 100%)',
                color: '#1A1202',
              }}
            >
              Yearly (best value)
            </button>
          </div>
        </Dialog>
      )}

      {showScheduleDialog && (
        <ScheduleDialog
          onCancel={() => setShowScheduleDialog(false)}
          onSave={handleSaveSchedule}
          onError={showToast}
        />
      )}

      {showCustomAppDialog && (
        <CustomAppDialog
          onCancel={() => setShowCustomAppDialog(false)}
          onAdd={handleAddCustomApp}
        />
      )}

      {showGoalDialog && (
        <DailyGoalDialog
          currentMinutes={dailyGoalMin}
          onCancel={() => setShowGoalDialog(false)}
          onSave={handleSaveDailyGoal}
        />
      )}

      {/* ---------- Full-screen BlockActivity overlay ---------- */}
      {blockedAppLabel && (
        <BlockScreen
          appLabel={blockedAppLabel}
          intent={activeIntent}
          onDismiss={() => setBlockedAppLabel(null)}
        />
      )}

      {/* ---------- Toast ---------- */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-24 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-full border px-5 py-3 text-center text-sm font-semibold shadow-2xl"
          style={{
            backgroundColor: '#1E293B',
            borderColor: 'var(--fl-accent-soft-border)',
            color: 'var(--fl-text)',
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
