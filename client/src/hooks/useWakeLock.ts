import { useEffect, useRef } from 'react';

/**
 * Keeps the screen awake during gameplay using the Screen Wake Lock API.
 * Automatically re-acquires lock when tab becomes visible again.
 */
export function useWakeLock(enabled: boolean = true) {
  const sentinelRef = useRef<any>(null);

  useEffect(() => {
    if (!enabled || !('wakeLock' in navigator)) {
      return;
    }

    let isCancelled = false;

    async function requestLock() {
      try {
        if (!isCancelled && (navigator as any).wakeLock) {
          sentinelRef.current = await (navigator as any).wakeLock.request('screen');
          console.log('[WakeLock] Screen wake lock acquired.');
        }
      } catch (err: any) {
        console.warn('[WakeLock] Could not acquire lock:', err.message);
      }
    }

    requestLock();

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && enabled) {
        requestLock();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      isCancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (sentinelRef.current) {
        sentinelRef.current.release().catch(() => {});
        sentinelRef.current = null;
        console.log('[WakeLock] Released.');
      }
    };
  }, [enabled]);
}
