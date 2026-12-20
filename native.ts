import { Capacitor, registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import type { AppEntry } from './apps';
import type { PermissionState } from './focusPrefs';

/** True when running inside the real Android app (not in a browser). */
export const isNative = Capacitor.isNativePlatform();

export interface BillingState {
  /** Google Play has answered, so `premium` can be trusted. */
  queried: boolean;
  premium: boolean;
  available: boolean;
  monthly: string;
  yearly: string;
}

export interface SyncPayload {
  endMs: number;
  totalMs: number;
  packages: string[];
  schedules: string;
  intent: string;
}

interface FocusNativePlugin {
  getPermissions(): Promise<PermissionState>;
  openPermission(options: { key: keyof PermissionState }): Promise<void>;
  getInstalledApps(): Promise<{ apps: AppEntry[] }>;
  sync(options: SyncPayload): Promise<void>;
  getStats(): Promise<{ blocksToday: number; active: boolean }>;
  getBilling(): Promise<BillingState>;
  refreshBilling(): Promise<BillingState>;
  purchase(options: { plan: string }): Promise<{ started: boolean }>;
  addListener(
    eventName: 'billing',
    listener: (state: BillingState) => void,
  ): Promise<PluginListenerHandle>;
}

/** Bridge to the Kotlin code in the Android app (android/app/src/main/java/.../FocusNativePlugin.kt). */
export const FocusNative = registerPlugin<FocusNativePlugin>('FocusNative');
