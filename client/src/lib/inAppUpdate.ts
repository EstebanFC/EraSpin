import { Capacitor } from '@capacitor/core';
import {
  AppUpdate,
  AppUpdateAvailability,
  AppUpdateResultCode,
  FlexibleUpdateInstallStatus,
} from '@capawesome/capacitor-app-update';

export interface NativeUpdateStatus {
  available: boolean;
  immediateAllowed: boolean;
  flexibleAllowed: boolean;
  downloaded: boolean;
  availableVersionCode?: string;
}

export async function checkNativePlayUpdate(): Promise<NativeUpdateStatus> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    return { available: false, immediateAllowed: false, flexibleAllowed: false, downloaded: false };
  }
  try {
    const info = await AppUpdate.getAppUpdateInfo();
    const available =
      info.updateAvailability === AppUpdateAvailability.UPDATE_AVAILABLE ||
      info.updateAvailability === AppUpdateAvailability.UPDATE_IN_PROGRESS;
    const downloaded = info.installStatus === FlexibleUpdateInstallStatus.DOWNLOADED;
    return {
      available: available || downloaded,
      immediateAllowed: Boolean(info.immediateUpdateAllowed),
      flexibleAllowed: Boolean(info.flexibleUpdateAllowed),
      downloaded,
      availableVersionCode: info.availableVersionCode,
    };
  } catch {
    return { available: false, immediateAllowed: false, flexibleAllowed: false, downloaded: false };
  }
}

export async function triggerNativeInAppUpdate(
  mode: 'immediate' | 'flexible',
  fallbackUrl?: string
): Promise<'started' | 'completed' | 'opened_store' | 'canceled' | 'failed'> {
  if (!Capacitor.isNativePlatform()) {
    if (fallbackUrl) window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
    return 'opened_store';
  }

  const platform = Capacitor.getPlatform();
  if (platform === 'ios') {
    try {
      await AppUpdate.openAppStore();
      return 'opened_store';
    } catch {
      if (fallbackUrl) window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
      return 'opened_store';
    }
  }

  // Android: Use official Google Play In-App Updates (downloads & installs inside EraSpin!)
  try {
    const info = await AppUpdate.getAppUpdateInfo();

    if (info.installStatus === FlexibleUpdateInstallStatus.DOWNLOADED) {
      await AppUpdate.completeFlexibleUpdate();
      return 'completed';
    }

    const isAvail =
      info.updateAvailability === AppUpdateAvailability.UPDATE_AVAILABLE ||
      info.updateAvailability === AppUpdateAvailability.UPDATE_IN_PROGRESS;

    if (isAvail) {
      if (mode === 'immediate' && info.immediateUpdateAllowed) {
        const res = await AppUpdate.performImmediateUpdate();
        if (res.code === AppUpdateResultCode.OK) return 'started';
        if (res.code === AppUpdateResultCode.CANCELED) return 'canceled';
      }

      if (mode === 'flexible' && info.flexibleUpdateAllowed) {
        const res = await AppUpdate.startFlexibleUpdate();
        if (res.code === AppUpdateResultCode.OK) return 'started';
        if (res.code === AppUpdateResultCode.CANCELED) return 'canceled';
      }

      if (info.immediateUpdateAllowed) {
        const res = await AppUpdate.performImmediateUpdate();
        if (res.code === AppUpdateResultCode.OK) return 'started';
        if (res.code === AppUpdateResultCode.CANCELED) return 'canceled';
      }
    }

    // Fallback: open Play Store entry directly to EraSpin so user doesn't have to search
    await AppUpdate.openAppStore({ androidPackageName: 'com.eraspin.mobile' });
    return 'opened_store';
  } catch {
    try {
      await AppUpdate.openAppStore({ androidPackageName: 'com.eraspin.mobile' });
      return 'opened_store';
    } catch {
      if (fallbackUrl) window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
      return 'failed';
    }
  }
}

export async function completeNativeFlexibleUpdate(): Promise<void> {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return;
  try {
    await AppUpdate.completeFlexibleUpdate();
  } catch {
    // ignore
  }
}

export function listenFlexibleUpdateState(
  onChange: (state: { status: FlexibleUpdateInstallStatus; percent: number | null }) => void
): () => void {
  if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') {
    return () => {};
  }
  let removeFn: (() => void) | null = null;
  AppUpdate.addListener('onFlexibleUpdateStateChange', (state) => {
    const pct =
      state.bytesDownloaded !== undefined &&
      state.totalBytesToDownload &&
      state.totalBytesToDownload > 0
        ? Math.min(100, Math.round((state.bytesDownloaded / state.totalBytesToDownload) * 100))
        : null;
    onChange({ status: state.installStatus, percent: pct });
  })
    .then((handle) => {
      removeFn = () => {
        void handle.remove();
      };
    })
    .catch(() => {});

  return () => {
    if (removeFn) removeFn();
  };
}
