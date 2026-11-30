import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.eraspin.tv',
  appName: 'EraSpin TV',
  webDir: 'dist',
  server: {
    url: 'https://era-spin.vercel.app/tv',
    cleartext: true,
  },
  android: {
    allowMixedContent: true,
  }
};

export default config;
