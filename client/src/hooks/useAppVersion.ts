import { useEffect, useState, useCallback } from 'react';
import { Socket } from 'socket.io-client';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { getApiUrl } from '../config/api';
import { APP_VERSION, AppVersionInfo, compareSemver } from '../config/version';

export type VersionStatus = 'ok' | 'optional_update' | 'force_update';

export function useAppVersion(socket: Socket | null) {
  const [status, setStatus] = useState<VersionStatus>('ok');
  const [versionInfo, setVersionInfo] = useState<AppVersionInfo | null>(null);
  const [checking, setChecking] = useState<boolean>(false);

  const evaluatePayload = useCallback((info: AppVersionInfo) => {
    setVersionInfo(info);
    if (compareSemver(APP_VERSION, info.minSupportedVersion) < 0) {
      setStatus('force_update');
    } else if (compareSemver(APP_VERSION, info.latestVersion) < 0) {
      setStatus('optional_update');
    } else {
      setStatus('ok');
    }
  }, []);

  const checkVersion = useCallback(async () => {
    setChecking(true);
    try {
      const res = await fetch(
        getApiUrl(`/api/app-version?current=${encodeURIComponent(APP_VERSION)}&_t=${Date.now()}`),
        {
          cache: 'no-store',
          headers: {
            'X-App-Version': APP_VERSION,
          },
        }
      );
      if (!res.ok) return;
      const data = await res.json();
      if (data?.success && data.latestVersion && data.minSupportedVersion) {
        evaluatePayload({
          latestVersion: data.latestVersion,
          minSupportedVersion: data.minSupportedVersion,
          releaseNotes: data.releaseNotes || '',
          downloads: data.downloads,
          isForceUpdate: data.isForceUpdate,
          hasOptionalUpdate: data.hasOptionalUpdate,
        });
      }
    } catch {
      // Offline or transient error: keep last known status
    } finally {
      setChecking(false);
    }
  }, [evaluatePayload]);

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
    recheck: checkVersion,
  };
}
