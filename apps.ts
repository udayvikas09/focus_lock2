export type AppCategory = 'social' | 'game' | 'video' | 'other';

export interface AppEntry {
  packageName: string;
  label: string;
  category: AppCategory;
  /** PNG data URL of the real app icon (only on Android). */
  icon?: string;
}

/**
 * Sample app list matching Android ApplicationInfo categories (Social, Games, Video, Other).
 * Web browsers cannot enumerate installed device apps via PackageManager.
 */
export const INSTALLED_APPS: AppEntry[] = [
  { packageName: 'com.instagram.android', label: 'Instagram', category: 'social' },
  { packageName: 'com.zhiliaoapp.musically', label: 'TikTok', category: 'social' },
  { packageName: 'com.twitter.android', label: 'X', category: 'social' },
  { packageName: 'com.facebook.katana', label: 'Facebook', category: 'social' },
  { packageName: 'com.snapchat.android', label: 'Snapchat', category: 'social' },
  { packageName: 'com.reddit.frontpage', label: 'Reddit', category: 'social' },
  { packageName: 'com.discord', label: 'Discord', category: 'social' },
  { packageName: 'com.whatsapp', label: 'WhatsApp', category: 'social' },
  { packageName: 'com.google.android.youtube', label: 'YouTube', category: 'video' },
  { packageName: 'com.netflix.mediaclient', label: 'Netflix', category: 'video' },
  { packageName: 'tv.twitch.android.app', label: 'Twitch', category: 'video' },
  { packageName: 'in.startv.hotstar', label: 'Hotstar', category: 'video' },
  { packageName: 'com.amazon.avod.thirdpartyclient', label: 'Prime Video', category: 'video' },
  { packageName: 'com.supercell.clashroyale', label: 'Clash Royale', category: 'game' },
  { packageName: 'com.supercell.clashofclans', label: 'Clash of Clans', category: 'game' },
  { packageName: 'com.dts.freefireth', label: 'Free Fire', category: 'game' },
  { packageName: 'com.pubg.imobile', label: 'BGMI', category: 'game' },
  { packageName: 'com.chess', label: 'Chess', category: 'game' },
  { packageName: 'com.android.chrome', label: 'Chrome', category: 'other' },
  { packageName: 'com.spotify.music', label: 'Spotify', category: 'other' },
  { packageName: 'com.amazon.mShop.android.shopping', label: 'Amazon', category: 'other' },
  { packageName: 'com.flipkart.android', label: 'Flipkart', category: 'other' },
];
