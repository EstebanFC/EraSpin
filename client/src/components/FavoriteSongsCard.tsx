import React, { useState, useEffect, useCallback } from 'react';
import { Heart, ExternalLink, Trash2, ChevronDown, ChevronUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  SavedFavoriteSong,
  readLocalFavorites,
  writeLocalFavorites,
} from './FavoriteSongButton';

export const FavoriteSongsCard: React.FC = () => {
  const { isAuthenticated, authFetch } = useAuth();
  const [songs, setSongs] = useState<SavedFavoriteSong[]>(() => readLocalFavorites());
  const [expanded, setExpanded] = useState(false);

  const loadFavorites = useCallback(async () => {
    if (!isAuthenticated) {
      setSongs(readLocalFavorites());
      return;
    }
    try {
      const res = await authFetch('/api/favorites');
      const data = await res.json().catch(() => null);
      if (data?.success && Array.isArray(data.favorites)) {
        const merged = data.favorites as SavedFavoriteSong[];
        setSongs(merged);
        writeLocalFavorites(merged);
      }
    } catch {
      setSongs(readLocalFavorites());
    }
  }, [isAuthenticated, authFetch]);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const handleRemove = async (songId: number) => {
    const next = songs.filter((s) => s.id !== songId);
    setSongs(next);
    writeLocalFavorites(next);
    if (isAuthenticated) {
      await authFetch(`/api/favorites/${songId}`, { method: 'POST' }).catch(() => {});
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-4 flex flex-col gap-3">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-2">
          <Heart className="w-4 h-4 text-pink-400 fill-pink-500/30" />
          <h2 className="text-xs font-black uppercase tracking-wider text-pink-300">
            Mis Rolones Guardados
          </h2>
          <span className="text-[11px] font-mono font-bold text-slate-400 bg-slate-950 border border-slate-800 px-2 py-0.5 rounded-full">
            {songs.length}
          </span>
        </div>
        {expanded ? (
          <ChevronUp className="w-4 h-4 text-slate-400" />
        ) : (
          <ChevronDown className="w-4 h-4 text-slate-400" />
        )}
      </button>

      {expanded && (
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {songs.length === 0 ? (
            <p className="text-xs text-slate-400 py-3 text-center">
              Toca el corazón <strong>❤️ Guardar rolón</strong> cuando se revele una canción para tenerla aquí con enlace directo a Spotify y YouTube.
            </p>
          ) : (
            songs.map((song) => {
              const q = encodeURIComponent(`${song.title} ${song.artist}`);
              const spotifyUrl = `https://open.spotify.com/search/${q}`;
              const ytUrl = `https://www.youtube.com/results?search_query=${q}`;
              return (
                <div
                  key={song.id}
                  className="bg-slate-950/80 border border-slate-800 rounded-2xl p-2.5 flex items-center gap-2.5"
                >
                  {song.cover_url ? (
                    <img
                      src={song.cover_url}
                      alt={song.title}
                      className="w-10 h-10 rounded-xl object-cover shrink-0 border border-slate-800"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-lg shrink-0">
                      🎵
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate">{song.title}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {song.artist} • <span className="text-cyan-300 font-mono">{song.release_year}</span>
                    </div>
                    <div className="flex items-center gap-1.5 mt-1">
                      <a
                        href={spotifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25"
                      >
                        Spotify <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                      <a
                        href={ytUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 border border-rose-500/35 text-rose-300 hover:bg-rose-500/25"
                      >
                        YouTube <ExternalLink className="w-2.5 h-2.5" />
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(song.id)}
                    className="p-1.5 rounded-xl text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition shrink-0"
                    title="Quitar de favoritas"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
