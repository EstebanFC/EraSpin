import { useState, useRef, useEffect, useCallback } from 'react';

// Minimal silent WAV (44 bytes) used to unlock HTMLAudioElement inside a user gesture on iOS WKWebView/Safari
const SILENT_WAV_DATA_URI =
  'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA';

export function useAudioPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackRef = useRef<{ title?: string; artist?: string } | null>(null);
  const unlockedRef = useRef(false);

  useEffect(() => {
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;

    const handleTimeUpdate = () => {
      if (audio.duration) {
        setCurrentTime(audio.currentTime);
        setProgress((audio.currentTime / Math.min(audio.duration, 30)) * 100);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setProgress(100);
    };

    const handleError = async (e: any) => {
      console.warn('[AudioPlayer] Audio playback error (possible expired CDN link):', e);
      setIsPlaying(false);

      // Attempt live fallback if song metadata is present
      if (fallbackRef.current && audioRef.current) {
        const { title, artist } = fallbackRef.current;
        fallbackRef.current = null; // Prevent retry loops
        try {
          console.log('[AudioPlayer] Attempting dynamic preview recovery for:', title, artist);
          const cleanTitle = (title || '').replace(/\(.*?\)/g, '').trim();
          const cleanArtist = (artist || '').split(/&|feat|ft\./i)[0].trim();
          const q = encodeURIComponent(`${cleanTitle} ${cleanArtist}`);

          // 1. Try iTunes Live Search
          const itunesRes = await fetch(`https://itunes.apple.com/search?term=${q}&entity=song&limit=1`);
          if (itunesRes.ok) {
            const data: any = await itunesRes.json();
            const freshUrl = data.results?.[0]?.previewUrl;
            if (freshUrl && audioRef.current) {
              console.log('[AudioPlayer] Recovered live audio preview from iTunes:', freshUrl);
              audioRef.current.src = freshUrl;
              audioRef.current.currentTime = 0;
              await audioRef.current.play();
              setIsPlaying(true);
              return;
            }
          }

          // 2. Try Deezer Live Search
          const deezerRes = await fetch(`https://api.deezer.com/search?q=${q}&limit=1`);
          if (deezerRes.ok) {
            const data: any = await deezerRes.json();
            const freshUrl = data.data?.[0]?.preview;
            if (freshUrl && audioRef.current) {
              console.log('[AudioPlayer] Recovered live audio preview from Deezer:', freshUrl);
              audioRef.current.src = freshUrl;
              audioRef.current.currentTime = 0;
              await audioRef.current.play();
              setIsPlaying(true);
              return;
            }
          }
        } catch (recoveryErr) {
          console.warn('[AudioPlayer] Automatic recovery failed:', recoveryErr);
        }
      }
    };

    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.src = '';
    };
  }, []);

  const unlockAudio = useCallback(() => {
    if (unlockedRef.current || !audioRef.current) return;
    const audio = audioRef.current;
    try {
      const prevSrc = audio.src;
      audio.muted = true;
      audio.src = SILENT_WAV_DATA_URI;
      const p = audio.play();
      if (p && typeof p.then === 'function') {
        p.then(() => {
          audio.pause();
          audio.currentTime = 0;
          audio.muted = false;
          if (prevSrc) audio.src = prevSrc;
          unlockedRef.current = true;
          setAutoplayBlocked(false);
        }).catch(() => {
          audio.muted = false;
        });
      }
    } catch {
      audio.muted = false;
    }
  }, []);

  const playSong = useCallback((url: string, title?: string, artist?: string) => {
    if (!audioRef.current) return;
    const audio = audioRef.current;
    fallbackRef.current = title && artist ? { title, artist } : null;

    audio.pause();
    audio.currentTime = 0;
    audio.muted = false;
    audio.src = url;

    audio.play()
      .then(() => {
        unlockedRef.current = true;
        setAutoplayBlocked(false);
        setIsPlaying(true);
        setProgress(0);
        setCurrentTime(0);
      })
      .catch((err) => {
        console.warn('[AudioPlayer] Autoplay prevented, requires user touch:', err);
        setAutoplayBlocked(true);
        setIsPlaying(false);
      });
  }, []);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      setAutoplayBlocked(false);
      setProgress(0);
    }
  }, []);

  const toggle = useCallback(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.muted = false;
      audioRef.current.play()
        .then(() => {
          unlockedRef.current = true;
          setAutoplayBlocked(false);
          setIsPlaying(true);
        })
        .catch(() => {
          setAutoplayBlocked(true);
          setIsPlaying(false);
        });
    }
  }, [isPlaying]);

  return {
    isPlaying,
    autoplayBlocked,
    progress,
    currentTime,
    duration,
    unlockAudio,
    playSong,
    stop,
    toggle,
  };
}
