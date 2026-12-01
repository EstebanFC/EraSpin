import { useState, useRef, useEffect, useCallback } from 'react';

export function useAudioPlayer() {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0); // 0 to 100
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackRef = useRef<{ title?: string; artist?: string } | null>(null);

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

  const playSong = useCallback((url: string, title?: string, artist?: string) => {
    if (!audioRef.current) return;
    const audio = audioRef.current;
    fallbackRef.current = title && artist ? { title, artist } : null;

    audio.pause();
    audio.currentTime = 0;
    audio.src = url;

    audio.play()
      .then(() => {
        setIsPlaying(true);
        setProgress(0);
        setCurrentTime(0);
      })
      .catch((err) => {
        console.warn('[AudioPlayer] Autoplay prevented, requires user touch:', err);
        setIsPlaying(false);
      });
  }, []);

  const stop = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setIsPlaying(false);
      setProgress(0);
    }
  }, []);

  const toggle = useCallback(() => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }
  }, [isPlaying]);

  return {
    isPlaying,
    progress,
    currentTime,
    duration,
    playSong,
    stop,
    toggle,
  };
}
