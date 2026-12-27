import React, { useState, useEffect } from 'react';
import { Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { playTap } from '../lib/soundFx';

export interface SavedFavoriteSong {
  id: number;
  title: string;
  artist: string;
  release_year: number;
  cover_url?: string | null;
}

const LOCAL_FAVS_KEY = 'eraspin_favorite_songs_v1';

export function readLocalFavorites(): SavedFavoriteSong[] {
  try {
    const raw = localStorage.getItem(LOCAL_FAVS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeLocalFavorites(list: SavedFavoriteSong[]): void {
  try {
    localStorage.setItem(LOCAL_FAVS_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // ignore storage errors
  }
}

export const FavoriteSongButton: React.FC<{
  songId: number;
  songTitle: string;
  songArtist: string;
  songYear: number;
  coverUrl?: string | null;
  compact?: boolean;
}> = ({ songId, songTitle, songArtist, songYear, coverUrl, compact = false }) => {
  const { isAuthenticated, authFetch } = useAuth();
  const [saved, setSaved] = useState<boolean>(() =>
    readLocalFavorites().some((s) => s.id === songId)
  );
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setSaved(readLocalFavorites().some((s) => s.id === songId));
  }, [songId]);

  const handleToggle = async () => {
    if (busy) return;
    playTap();
    const next = !saved;
    setSaved(next);

    const existing = readLocalFavorites().filter((s) => s.id !== songId);
    if (next) {
      writeLocalFavorites([
        { id: songId, title: songTitle, artist: songArtist, release_year: songYear, cover_url: coverUrl || null },
        ...existing,
      ]);
    } else {
      writeLocalFavorites(existing);
    }

    if (isAuthenticated) {
      setBusy(true);
      try {
        await authFetch(`/api/favorites/${songId}`, { method: 'POST' });
      } catch {
        // local cache still keeps favorite
      } finally {
        setBusy(false);
      }
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy}
      className={`inline-flex items-center gap-1 rounded-full border transition active:scale-95 ${
        compact ? 'px-2.5 py-1 text-[11px]' : 'px-3 py-1.5 text-xs'
      } font-bold ${
        saved
          ? 'bg-pink-500/20 border-pink-400/70 text-pink-200'
          : 'bg-slate-900/90 border-slate-700/80 text-slate-300 hover:text-pink-300 hover:border-pink-500/50'
      }`}
      title={saved ? 'Quitar de tus rolones guardados' : 'Guardar rolón en tus favoritas'}
    >
      <Heart className={`w-3.5 h-3.5 ${saved ? 'fill-pink-500 text-pink-500' : ''}`} />
      <span>{saved ? 'Guardada' : 'Guardar rolón'}</span>
    </button>
  );
};
