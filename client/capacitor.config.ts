import type { CapacitorConfig } from '@capacitor/cli';

const isTvVariant = process.env.VITE_APP_VARIANT === 'tv';
const remoteUrl = process.env.CAP_REMOTE_URL;

const config: CapacitorConfig = {
  appId: process.env.CAP_APP_ID || (isTvVariant ? 'com.eraspin.tv' : 'com.eraspin.mobile'),
  appName: process.env.CAP_APP_NAME || (isTvVariant ? 'EraSpin TV' : 'EraSpin'),
  webDir: 'dist',
  ...(remoteUrl
    ? {
        server: {
          url: remoteUrl,
          cleartext: remoteUrl.startsWith('http://'),
        },
      }
    : {
        server: {
          androidScheme: 'https',
          iosScheme: 'https',
        },
      }),
  ios: {
    contentInset: 'automatic',
    allowsLinkPreview: false,
    preferredContentMode: 'mobile',
  },
  android: {
    allowMixedContent: true,
  },
  plugins: {
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    SocialLogin: {
      providers: {
        google: true,
        facebook: false,
        apple: false,
        twitter: false,
      },
      logLevel: 1,
    },
  },
};

export default config;
