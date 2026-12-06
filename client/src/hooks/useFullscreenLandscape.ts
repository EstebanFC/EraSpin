import { useState, useEffect, useCallback } from 'react';

export function useFullscreenLandscape() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isLandscape, setIsLandscape] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth > window.innerHeight : false
  );
  const [rotateHint, setRotateHint] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      const landscapeNow = window.innerWidth > window.innerHeight;
      setIsLandscape(landscapeNow);
      if (landscapeNow) {
        setRotateHint(false);
      }
    };

    const handleFsChange = () => {
      const fsEl =
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement;
      setIsFullscreen(!!fsEl);
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

  const enterFullscreenLandscape = useCallback(async () => {
    try {
      const el = document.documentElement as any;
      if (!document.fullscreenElement && !(document as any).webkitFullscreenElement) {
        if (el.requestFullscreen) {
          await el.requestFullscreen();
        } else if (el.webkitRequestFullscreen) {
          await el.webkitRequestFullscreen();
        }
      }
    } catch {
      // Some browsers (e.g. iOS Safari) restrict requestFullscreen; still attempt orientation hint
    }

    let locked = false;
    try {
      const orientation = (window.screen as any)?.orientation;
      if (orientation && typeof orientation.lock === 'function') {
        await orientation.lock('landscape');
        locked = true;
      }
    } catch {
      locked = false;
    }

    if (!locked && window.innerWidth <= window.innerHeight) {
      setRotateHint(true);
      setTimeout(() => setRotateHint(false), 6000);
    }
  }, []);

  const exitFullscreen = useCallback(async () => {
    try {
      const orientation = (window.screen as any)?.orientation;
      if (orientation && typeof orientation.unlock === 'function') {
        orientation.unlock();
      }
    } catch {}

    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      } else if ((document as any).webkitFullscreenElement && (document as any).webkitExitFullscreen) {
        await (document as any).webkitExitFullscreen();
      }
    } catch {}
  }, []);

  const toggleFullscreenLandscape = useCallback(() => {
    if (isFullscreen) {
      exitFullscreen();
    } else {
      enterFullscreenLandscape();
    }
  }, [isFullscreen, enterFullscreenLandscape, exitFullscreen]);

  return {
    isFullscreen,
    isLandscape,
    rotateHint,
    enterFullscreenLandscape,
    exitFullscreen,
    toggleFullscreenLandscape,
  };
}
