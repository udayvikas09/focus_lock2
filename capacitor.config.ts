import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.focuslock.app',
  appName: 'Focus Lock',
  webDir: 'dist',
  backgroundColor: '#0B1020',
  plugins: {
    SystemBars: {
      style: 'DARK',
    },
  },
};

export default config;
