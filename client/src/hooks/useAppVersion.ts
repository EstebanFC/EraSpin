import { useEffect, useState, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { FlexibleUpdateInstallStatus } from '@capawesome/capacitor-app-update';
import { getApiUrl } from '../config/api';
import { APP_VERSION, AppVersionInfo, compareSemver } from '../config/version';
import {
  checkNativePlayUpdate,
  completeNativeFlexibleUpdate,
  listenFlexibleUpdateState,
} from '../lib/inAppUpdate';

export type VersionStatus = 'ok' | 'optional_update' | 'force_update';

export function useAppVersion(socket: Socket | null) {
  const [status, setStatus] = useState<VersionStatus>('ok');
  const [versionInfo, setVersionInfo] = useState<AppVersionInfo | null>(null);
  const [checking, setChecking] = useState<boolean>(false);
  const [nativeDownloading, setNativeDownloading] = useState<boolean>(false);
  const [nativeDownloadPercent, setNativeDownloadPercent] = useState<number | null>(null);
  const [nativeUpdateReady, setNativeUpdateReady] = useState<boolean>(false);

  const evaluatePayload = useCallback((info: AppVersionInfo, playAvailable = false) => {
    setVersionInfo(info);
    if (compareSemver(APP_VERSION, info.minSupportedVersion) < 0) {
      setStatus('force_update');
    } else if (compareSemver(APP_VERSION, info.latestVersion) < 0 || playAvailable) {
      setStatus('optional_update');
    } else {
      setStatus('ok');
    }
  }, []);

  const checkVersion = useCallback(async () => {
    setChecking(true);
    try {
      const [apiRes, playStatus] = await Promise.all([
        fetch(
          getApiUrl(`/api/app-version?current=${encodeURIComponent(APP_VERSION)}&_t=${Date.now()}`),
          {
            cache: 'no-store',
            headers: {
              'X-App-Version': APP_VERSION,
            },
          }
        ).catch(() => null),
        checkNativePlayUpdate(),
      ]);

      if (playStatus.downloaded) {
        setNativeUpdateReady(true);
        setNativeDownloading(false);
      }

      if (apiRes && apiRes.ok) {
        const data = await apiRes.json();
        if (data?.success && data.latestVersion && data.minSupportedVersion) {
          evaluatePayload(
            {
              latestVersion: data.latestVersion,
              minSupportedVersion: data.minSupportedVersion,
              releaseNotes: data.releaseNotes || '',
              downloads: data.downloads,
              isForceUpdate: data.isForceUpdate,
              hasOptionalUpdate: data.hasOptionalUpdate,
            },
            playStatus.available
          );
          return;
        }
      }

      // Even if server version wasn't bumped yet, Google Play Store itself can report an available update!
      if (playStatus.available) {
        setVersionInfo((prev) =>
          prev || {
            latestVersion: 'nueva',
            minSupportedVersion: APP_VERSION,
            releaseNotes: 'Hay una nueva actualización disponible en Google Play lista para descargar aquí mismo.',
            downloads: {
              mobile: 'https://play.google.com/store/apps/details?id=com.eraspin.mobile',
              tv: 'https://play.google.com/store/apps/details?id=com.eraspin.mobile',
              playStore: 'https://play.google.com/store/apps/details?id=com.eraspin.mobile',
              appStore: 'https://apps.apple.com/app/eraspin',
              releasesPage: 'https://eraspin.app',
            },
          }
        );
        setStatus((prev) => (prev === 'force_update' ? 'force_update' : 'optional_update'));
      }
    } catch {
      // Offline or transient error: keep last known status
    } finally {
      setChecking(false);
    }
  }, [evaluatePayload]);

  // Listen to Android Play Core flexible update download progress
  useEffect(() => {
    const cleanup = listenFlexibleUpdateState(({ status: installStatus, percent }) => {
      if (installStatus === FlexibleUpdateInstallStatus.DOWNLOADING || installStatus === FlexibleUpdateInstallStatus.PENDING) {
        setNativeDownloading(true);
        setNativeDownloadPercent(percent);
      } else if (installStatus === FlexibleUpdateInstallStatus.DOWNLOADED) {
        setNativeDownloading(false);
        setNativeDownloadPercent(100);
        setNativeUpdateReady(true);
      } else if (
        installStatus === FlexibleUpdateInstallStatus.FAILED ||
        installStatus === FlexibleUpdateInstallStatus.CANCELED
      ) {
        setNativeDownloading(false);
      }
    });
    return cleanup;
  }, []);

  // Initial check on app boot
  useEffect(() => {
    checkVersion();
  }, [checkVersion]);

  // Re-check whenever user returns to the app (web tab focus or native resume)
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkVersion();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    let capCleanup: (() => void) | null = null;
    if (Capacitor.isNativePlatform()) {
      CapApp.addListener('appStateChange', ({ isActive }) => {
        if (isActive) checkVersion();
      }).then((listener) => {
        capCleanup = () => listener.remove();
      });
    }

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      if (capCleanup) capCleanup();
    };
  }, [checkVersion]);

  // Instant server push if backend enforces a new minimum version while connected
  useEffect(() => {
    if (!socket) return;
    const onForceUpdate = (payload: AppVersionInfo) => {
      if (payload?.latestVersion && payload?.minSupportedVersion) {
        setVersionInfo(payload);
        setStatus('force_update');
      }
    };
    socket.on('force_update_required', onForceUpdate);
    return () => {
      socket.off('force_update_required', onForceUpdate);
    };
  }, [socket]);

  return {
    status,
    versionInfo,
    checking,
    nativeDownloading,
    nativeDownloadPercent,
    nativeUpdateReady,
    completeDownloadedUpdate: completeNativeFlexibleUpdate,
    recheck: checkVersion,
  };
}
