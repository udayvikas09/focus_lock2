import type { AppCategory } from './apps';

interface AppBadgeStyle {
  bg: string;
  fg: string;
  glow: string;
  short: string;
}

const KNOWN_BADGES: Record<string, AppBadgeStyle> = {
  'com.instagram.android': {
    bg: 'linear-gradient(135deg, #c084fc 0%, #f472b6 55%, #fb923c 100%)',
    fg: '#ffffff',
    glow: '0 8px 20px -6px rgba(244, 114, 182, 0.55)',
    short: 'IG',
  },
  'com.zhiliaoapp.musically': {
    bg: 'linear-gradient(135deg, #1f2937 0%, #0f172a 100%)',
    fg: '#5eead4',
    glow: '0 8px 20px -6px rgba(94, 234, 212, 0.35)',
    short: 'TT',
  },
  'com.twitter.android': {
    bg: 'linear-gradient(135deg, #334155 0%, #0f172a 100%)',
    fg: '#f8fafc',
    glow: '0 8px 18px -6px rgba(148, 163, 184, 0.3)',
    short: 'X',
  },
  'com.facebook.katana': {
    bg: 'linear-gradient(135deg, #60a5fa 0%, #1d4ed8 100%)',
    fg: '#ffffff',
    glow: '0 8px 20px -6px rgba(59, 130, 246, 0.55)',
    short: 'FB',
  },
  'com.snapchat.android': {
    bg: 'linear-gradient(135deg, #fef08a 0%, #facc15 100%)',
    fg: '#1e1b04',
    glow: '0 8px 20px -6px rgba(250, 204, 21, 0.45)',
    short: 'SC',
  },
  'com.reddit.frontpage': {
    bg: 'linear-gradient(135deg, #fb923c 0%, #ea580c 100%)',
    fg: '#ffffff',
    glow: '0 8px 20px -6px rgba(234, 88, 12, 0.5)',
    short: 'RD',
  },
  'com.discord': {
    bg: 'linear-gradient(135deg, #818cf8 0%, #4f46e5 100%)',
    fg: '#ffffff',
    glow: '0 8px 20px -6px rgba(99, 102, 241, 0.55)',
    short: 'DC',
  },
  'com.whatsapp': {
    bg: 'linear-gradient(135deg, #4ade80 0%, #059669 100%)',
    fg: '#04211a',
    glow: '0 8px 20px -6px rgba(16, 185, 129, 0.5)',
    short: 'WA',
  },
  'com.google.android.youtube': {
    bg: 'linear-gradient(135deg, #f87171 0%, #dc2626 100%)',
    fg: '#ffffff',
    glow: '0 8px 20px -6px rgba(239, 68, 68, 0.55)',
    short: 'YT',
  },
  'com.netflix.mediaclient': {
    bg: 'linear-gradient(135deg, #451a1a 0%, #18181b 100%)',
    fg: '#f87171',
    glow: '0 8px 20px -6px rgba(248, 113, 113, 0.4)',
    short: 'N',
  },
  'tv.twitch.android.app': {
    bg: 'linear-gradient(135deg, #a78bfa 0%, #7c3aed 100%)',
    fg: '#ffffff',
    glow: '0 8px 20px -6px rgba(139, 92, 246, 0.55)',
    short: 'TW',
  },
  'in.startv.hotstar': {
    bg: 'linear-gradient(135deg, #38bdf8 0%, #1e3a8a 100%)',
    fg: '#e0f2fe',
    glow: '0 8px 20px -6px rgba(14, 165, 233, 0.5)',
    short: 'HS',
  },
  'com.amazon.avod.thirdpartyclient': {
    bg: 'linear-gradient(135deg, #38bdf8 0%, #0369a1 100%)',
    fg: '#ffffff',
    glow: '0 8px 20px -6px rgba(56, 189, 248, 0.45)',
    short: 'PV',
  },
  'com.supercell.clashroyale': {
    bg: 'linear-gradient(135deg, #60a5fa 0%, #1e40af 100%)',
    fg: '#fef08a',
    glow: '0 8px 20px -6px rgba(59, 130, 246, 0.5)',
    short: 'CR',
  },
  'com.supercell.clashofclans': {
    bg: 'linear-gradient(135deg, #fbbf24 0%, #b45309 100%)',
    fg: '#1e1b04',
    glow: '0 8px 20px -6px rgba(245, 158, 11, 0.48)',
    short: 'CC',
  },
  'com.dts.freefireth': {
    bg: 'linear-gradient(135deg, #fb923c 0%, #9a3412 100%)',
    fg: '#fff7ed',
    glow: '0 8px 20px -6px rgba(249, 115, 22, 0.48)',
    short: 'FF',
  },
  'com.pubg.imobile': {
    bg: 'linear-gradient(135deg, #f59e0b 0%, #451a03 100%)',
    fg: '#fef3c7',
    glow: '0 8px 20px -6px rgba(217, 119, 6, 0.45)',
    short: 'BG',
  },
  'com.chess': {
    bg: 'linear-gradient(135deg, #86efac 0%, #166534 100%)',
    fg: '#052e16',
    glow: '0 8px 20px -6px rgba(74, 222, 128, 0.45)',
    short: 'CH',
  },
  'com.android.chrome': {
    bg: 'linear-gradient(135deg, #38bdf8 0%, #34d399 100%)',
    fg: '#04211a',
    glow: '0 8px 20px -6px rgba(52, 211, 153, 0.48)',
    short: 'CH',
  },
  'com.spotify.music': {
    bg: 'linear-gradient(135deg, #4ade80 0%, #15803d 100%)',
    fg: '#04211a',
    glow: '0 8px 20px -6px rgba(74, 222, 128, 0.48)',
    short: 'SP',
  },
  'com.amazon.mShop.android.shopping': {
    bg: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)',
    fg: '#1e1b04',
    glow: '0 8px 20px -6px rgba(245, 158, 11, 0.48)',
    short: 'AM',
  },
  'com.flipkart.android': {
    bg: 'linear-gradient(135deg, #60a5fa 0%, #2563eb 100%)',
    fg: '#fef08a',
    glow: '0 8px 20px -6px rgba(59, 130, 246, 0.5)',
    short: 'FK',
  },
};

const CATEGORY_FALLBACK: Record<AppCategory, { bg: string; fg: string; glow: string }> = {
  social: {
    bg: 'linear-gradient(135deg, #818cf8 0%, #6366f1 100%)',
    fg: '#ffffff',
    glow: '0 8px 20px -6px rgba(99, 102, 241, 0.5)',
  },
  video: {
    bg: 'linear-gradient(135deg, #fb7185 0%, #e11d48 100%)',
    fg: '#ffffff',
    glow: '0 8px 20px -6px rgba(244, 63, 94, 0.5)',
  },
  game: {
    bg: 'linear-gradient(135deg, #fbbf24 0%, #d97706 100%)',
    fg: '#1e1b04',
    glow: '0 8px 20px -6px rgba(245, 158, 11, 0.5)',
  },
  other: {
    bg: 'linear-gradient(135deg, #2dd4bf 0%, #0f766e 100%)',
    fg: '#04211a',
    glow: '0 8px 20px -6px rgba(20, 184, 166, 0.48)',
  },
};

export function getAppBadge(
  packageName: string,
  label: string,
  category: AppCategory,
): AppBadgeStyle {
  const known = KNOWN_BADGES[packageName];
  if (known) return known;
  const fallback = CATEGORY_FALLBACK[category];
  const letters = label
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  return {
    bg: fallback.bg,
    fg: fallback.fg,
    glow: fallback.glow,
    short: letters || label.slice(0, 2).toUpperCase(),
  };
}
