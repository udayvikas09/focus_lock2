/**
 * A repeating daily lock window. Days is a bit mask: bit 0 = Sunday ... bit 6 = Saturday.
 * If endMin is earlier than startMin, the window runs past midnight.
 */
export interface Schedule {
  startMin: number;
  endMin: number;
  days: number;
}

export function encodeSchedule(s: Schedule): string {
  return `${s.startMin}|${s.endMin}|${s.days}`;
}

export function decodeSchedule(raw: string): Schedule | null {
  const parts = raw.split('|');
  if (parts.length !== 3) return null;
  const startMin = Number.parseInt(parts[0], 10);
  const endMin = Number.parseInt(parts[1], 10);
  const days = Number.parseInt(parts[2], 10);
  if (Number.isNaN(startMin) || Number.isNaN(endMin) || Number.isNaN(days)) return null;
  return { startMin, endMin, days };
}

export const FREE_LIMIT_MINUTES = 60;

const KEY_PREFIX = 'focus_lock.';
const KEY_END = `${KEY_PREFIX}end_time_ms`;
const KEY_TOTAL = `${KEY_PREFIX}session_total_ms`;
const KEY_BLOCKED = `${KEY_PREFIX}blocked_packages`;
const KEY_SCHEDULES = `${KEY_PREFIX}schedules`;
const KEY_PREMIUM = `${KEY_PREFIX}premium`;
const KEY_PREMIUM_CHECKED = `${KEY_PREFIX}premium_checked_ms`;
const KEY_PERMS = `${KEY_PREFIX}permissions`;
const GRACE_MS = 3 * 24 * 60 * 60 * 1000; // works offline for 3 days

export interface PermissionState {
  accessibility: boolean;
  notifications: boolean;
  deviceAdmin: boolean;
}

export interface SessionRecord {
  id: string;
  startedAt: number;
  minutes: number;
  intent: string;
  appCount: number;
}

export interface FocusProfile {
  id: string;
  name: string;
  minutes: number;
  packages: string[];
  soundMode: 'off' | 'brown' | 'rain' | 'drone';
  builtIn?: boolean;
}

export interface ParkedThought {
  id: string;
  text: string;
  createdAt: number;
  done: boolean;
}

export interface CustomApp {
  packageName: string;
  label: string;
  category: 'social' | 'game' | 'video' | 'other';
}

export const BUILT_IN_PROFILES: FocusProfile[] = [
  {
    id: 'deep-work',
    name: 'Deep work',
    minutes: 50,
    packages: [
      'com.instagram.android',
      'com.zhiliaoapp.musically',
      'com.twitter.android',
      'com.reddit.frontpage',
      'com.google.android.youtube',
      'com.discord',
    ],
    soundMode: 'brown',
    builtIn: true,
  },
  {
    id: 'study-sprint',
    name: 'Study sprint',
    minutes: 25,
    packages: [
      'com.instagram.android',
      'com.zhiliaoapp.musically',
      'com.snapchat.android',
      'com.whatsapp',
      'com.google.android.youtube',
    ],
    soundMode: 'rain',
    builtIn: true,
  },
  {
    id: 'wind-down',
    name: 'Wind down',
    minutes: 60,
    packages: [
      'com.instagram.android',
      'com.zhiliaoapp.musically',
      'com.twitter.android',
      'com.facebook.katana',
      'com.reddit.frontpage',
      'com.google.android.youtube',
      'com.netflix.mediaclient',
      'tv.twitch.android.app',
    ],
    soundMode: 'drone',
    builtIn: true,
  },
];

function getLong(key: string, fallback = 0): number {
  try {
    const v = localStorage.getItem(key);
    if (v === null) return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  } catch {
    return fallback;
  }
}

function setLong(key: string, value: number): void {
  try {
    localStorage.setItem(key, String(Math.floor(value)));
  } catch {
    // Ignore storage quota errors
  }
}

function getString(key: string, fallback = ''): string {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function setString(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota errors
  }
}

function dayKey(offset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
}

function endAt(now: Date, dayOffset: number, minuteOfDay: number): number {
  const d = new Date(now.getTime());
  d.setDate(d.getDate() + dayOffset);
  d.setHours(Math.floor(minuteOfDay / 60), minuteOfDay % 60, 0, 0);
  return d.getTime();
}

function windowEnd(s: Schedule, now: Date): number {
  if (s.startMin === s.endMin) return 0;
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const dow = now.getDay(); // 0 = Sunday
  const today = ((s.days >> dow) & 1) === 1;
  const yesterday = ((s.days >> ((dow + 6) % 7)) & 1) === 1;
  if (s.startMin < s.endMin) {
    if (today && nowMin >= s.startMin && nowMin < s.endMin) {
      return endAt(now, 0, s.endMin);
    }
  } else {
    if (today && nowMin >= s.startMin) return endAt(now, 1, s.endMin);
    if (yesterday && nowMin < s.endMin) return endAt(now, 0, s.endMin);
  }
  return 0;
}

export const FocusPrefs = {
  FREE_LIMIT_MINUTES,

  // ---------------- Permissions (web simulation of Android OS settings) ----------------
  permissions(): PermissionState {
    try {
      const raw = localStorage.getItem(KEY_PERMS);
      if (!raw) return { accessibility: false, notifications: false, deviceAdmin: false };
      const parsed = JSON.parse(raw) as Partial<PermissionState>;
      return {
        accessibility: Boolean(parsed.accessibility),
        notifications: Boolean(parsed.notifications),
        deviceAdmin: Boolean(parsed.deviceAdmin),
      };
    } catch {
      return { accessibility: false, notifications: false, deviceAdmin: false };
    }
  },

  setPermission(key: keyof PermissionState, value: boolean): void {
    const next = { ...this.permissions(), [key]: value };
    setString(KEY_PERMS, JSON.stringify(next));
  },

  // ---------------- Session ----------------
  blocked(): string[] {
    try {
      const raw = localStorage.getItem(KEY_BLOCKED);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  },

  saveSelection(blockedPackages: string[]): void {
    setString(KEY_BLOCKED, JSON.stringify(Array.from(new Set(blockedPackages))));
  },

  manualEnd(): number {
    return getLong(KEY_END, 0);
  },

  totalMs(): number {
    return getLong(KEY_TOTAL, 0);
  },

  /** Schedules in the text format the native blocker understands. */
  schedulesRaw(): string {
    return getString(KEY_SCHEDULES, '');
  },

  /** Used on Android: the native blocker is the one that counts blocked attempts. */
  setBlocksToday(n: number): void {
    setLong(`${KEY_PREFIX}blk_${dayKey(0)}`, n);
  },

  activeIntent(): string {
    return getString(`${KEY_PREFIX}active_intent`, '');
  },

  /** The moment the current lock ends (manual session or schedule), or 0 if not locked. */
  endTime(): number {
    const now = Date.now();
    const end = Math.max(this.manualEnd(), this.scheduleEnd(now));
    return end > now ? end : 0;
  },

  isActive(): boolean {
    return this.endTime() > 0;
  },

  remainingMs(): number {
    return Math.max(0, this.endTime() - Date.now());
  },

  /** 0..1 fraction of the current manual session that is left (schedules show as full). */
  progressLeft(): number {
    const total = getLong(KEY_TOTAL, 0);
    if (total <= 0) return 1;
    const left = (this.manualEnd() - Date.now()) / total;
    return Math.min(1, Math.max(0, left));
  },

  start(minutes: number, blockedPackages: string[], intent = ''): void {
    const now = Date.now();
    const day = dayKey(0);
    const totalMs = minutes * 60_000;
    const trimmedIntent = intent.trim();
    setLong(KEY_END, now + totalMs);
    setLong(KEY_TOTAL, totalMs);
    setString(`${KEY_PREFIX}active_intent`, trimmedIntent);
    this.saveSelection(blockedPackages);
    setLong(`${KEY_PREFIX}min_${day}`, getLong(`${KEY_PREFIX}min_${day}`, 0) + minutes);
    setLong(`${KEY_PREFIX}sessions`, getLong(`${KEY_PREFIX}sessions`, 0) + 1);
    setLong(`${KEY_PREFIX}total_min`, getLong(`${KEY_PREFIX}total_min`, 0) + minutes);

    const record: SessionRecord = {
      id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
      startedAt: now,
      minutes,
      intent: trimmedIntent,
      appCount: blockedPackages.length,
    };
    const nextHistory = [record, ...this.history()].slice(0, 20);
    setString(`${KEY_PREFIX}history`, JSON.stringify(nextHistory));
  },

  // ---------------- History ----------------
  history(): SessionRecord[] {
    try {
      const raw = localStorage.getItem(`${KEY_PREFIX}history`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SessionRecord[]) : [];
    } catch {
      return [];
    }
  },

  clearHistory(): void {
    setString(`${KEY_PREFIX}history`, '[]');
  },

  last7Days(): { key: string; label: string; minutes: number; isToday: boolean }[] {
    const out: { key: string; label: string; minutes: number; isToday: boolean }[] = [];
    const dayShort = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    for (let offset = -6; offset <= 0; offset++) {
      const d = new Date();
      d.setDate(d.getDate() + offset);
      const key = dayKey(offset);
      out.push({
        key,
        label: dayShort[d.getDay()],
        minutes: getLong(`${KEY_PREFIX}min_${key}`, 0),
        isToday: offset === 0,
      });
    }
    return out;
  },

  // ---------------- Plan ----------------
  setPremium(premium: boolean): void {
    setString(KEY_PREMIUM, premium ? 'true' : 'false');
    setLong(KEY_PREMIUM_CHECKED, Date.now());
  },

  isPremium(): boolean {
    if (getString(KEY_PREMIUM, 'false') !== 'true') return false;
    return Date.now() - getLong(KEY_PREMIUM_CHECKED, 0) < GRACE_MS;
  },

  // ---------------- Schedules (Premium) ----------------
  schedules(): Schedule[] {
    const raw = getString(KEY_SCHEDULES, '');
    if (!raw) return [];
    return raw
      .split(';')
      .map(decodeSchedule)
      .filter((s): s is Schedule => s !== null);
  },

  saveSchedules(list: Schedule[]): void {
    setString(KEY_SCHEDULES, list.map(encodeSchedule).join(';'));
  },

  addSchedule(s: Schedule): void {
    this.saveSchedules([...this.schedules(), s]);
  },

  removeSchedule(index: number): void {
    const list = this.schedules();
    if (index >= 0 && index < list.length) {
      list.splice(index, 1);
      this.saveSchedules(list);
    }
  },

  scheduleEnd(nowMs: number): number {
    if (!this.isPremium()) return 0;
    const list = this.schedules();
    if (list.length === 0) return 0;
    const now = new Date(nowMs);
    let best = 0;
    for (const s of list) {
      const end = windowEnd(s, now);
      if (end > best) best = end;
    }
    return best;
  },

  // ---------------- Statistics ----------------
  focusMinutesToday(): number {
    return getLong(`${KEY_PREFIX}min_${dayKey(0)}`, 0);
  },

  blocksToday(): number {
    return getLong(`${KEY_PREFIX}blk_${dayKey(0)}`, 0);
  },

  addBlock(): void {
    const key = `${KEY_PREFIX}blk_${dayKey(0)}`;
    setLong(key, getLong(key, 0) + 1);
  },

  /** Consecutive days with at least one focus session (today counts once it has one). */
  streak(): number {
    let offset = getLong(`${KEY_PREFIX}min_${dayKey(0)}`, 0) > 0 ? 0 : -1;
    let count = 0;
    while (getLong(`${KEY_PREFIX}min_${dayKey(offset)}`, 0) > 0) {
      count++;
      offset--;
    }
    return count;
  },

  totalSessions(): number {
    return getLong(`${KEY_PREFIX}sessions`, 0);
  },

  totalMinutes(): number {
    return getLong(`${KEY_PREFIX}total_min`, 0);
  },

  // ---------------- Daily Goal ----------------
  dailyGoalMinutes(): number {
    return Math.max(5, getLong(`${KEY_PREFIX}daily_goal_min`, 120));
  },

  setDailyGoalMinutes(minutes: number): void {
    setLong(`${KEY_PREFIX}daily_goal_min`, Math.min(720, Math.max(5, minutes)));
  },

  // ---------------- Focus Profiles ----------------
  customProfiles(): FocusProfile[] {
    try {
      const raw = localStorage.getItem(`${KEY_PREFIX}profiles`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as FocusProfile[]) : [];
    } catch {
      return [];
    }
  },

  allProfiles(): FocusProfile[] {
    return [...BUILT_IN_PROFILES, ...this.customProfiles()];
  },

  saveProfile(profile: Omit<FocusProfile, 'id' | 'builtIn'>): FocusProfile {
    const created: FocusProfile = {
      ...profile,
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      builtIn: false,
    };
    const next = [...this.customProfiles(), created];
    setString(`${KEY_PREFIX}profiles`, JSON.stringify(next));
    return created;
  },

  removeProfile(id: string): void {
    const next = this.customProfiles().filter((p) => p.id !== id);
    setString(`${KEY_PREFIX}profiles`, JSON.stringify(next));
  },

  // ---------------- Thought Parking Lot ----------------
  thoughts(): ParkedThought[] {
    try {
      const raw = localStorage.getItem(`${KEY_PREFIX}thoughts`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as ParkedThought[]) : [];
    } catch {
      return [];
    }
  },

  saveThoughts(list: ParkedThought[]): void {
    setString(`${KEY_PREFIX}thoughts`, JSON.stringify(list));
  },

  addThought(text: string): ParkedThought[] {
    const item: ParkedThought = {
      id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: text.trim(),
      createdAt: Date.now(),
      done: false,
    };
    const next = [item, ...this.thoughts()].slice(0, 50);
    this.saveThoughts(next);
    return next;
  },

  toggleThought(id: string): ParkedThought[] {
    const next = this.thoughts().map((t) => (t.id === id ? { ...t, done: !t.done } : t));
    this.saveThoughts(next);
    return next;
  },

  removeThought(id: string): ParkedThought[] {
    const next = this.thoughts().filter((t) => t.id !== id);
    this.saveThoughts(next);
    return next;
  },

  clearCompletedThoughts(): ParkedThought[] {
    const next = this.thoughts().filter((t) => !t.done);
    this.saveThoughts(next);
    return next;
  },

  // ---------------- Custom Apps ----------------
  customApps(): CustomApp[] {
    try {
      const raw = localStorage.getItem(`${KEY_PREFIX}custom_apps`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as CustomApp[]) : [];
    } catch {
      return [];
    }
  },

  addCustomApp(label: string, category: CustomApp['category']): CustomApp {
    const slug = label
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '.')
      .replace(/^\.+|\.+$/g, '');
    const app: CustomApp = {
      packageName: `custom.${slug || Date.now()}`,
      label: label.trim(),
      category,
    };
    const existing = this.customApps().filter((a) => a.packageName !== app.packageName);
    setString(`${KEY_PREFIX}custom_apps`, JSON.stringify([app, ...existing]));
    return app;
  },

  removeCustomApp(packageName: string): CustomApp[] {
    const next = this.customApps().filter((a) => a.packageName !== packageName);
    setString(`${KEY_PREFIX}custom_apps`, JSON.stringify(next));
    return next;
  },
};
