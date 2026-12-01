export interface Song {
  id: number;
  title: string;
  artist: string;
  release_year: number;
  api_provider: 'itunes' | 'deezer';
  external_track_id: string;
  preview_url: string;
  cover_url: string;
  difficulty: number;
}

export interface TimelineCard {
  song_id: number;
  title: string;
  artist: string;
  year: number;
  cover_url?: string | null;
}

export interface LocalPlayer {
  id: string;
  name: string;
  avatar: string;
  timeline: TimelineCard[];
  score: number;
  lives?: number;
  instruments: string[];
}

export interface RemotePlayer {
  id: string | number;
  socketId: string;
  nickname: string;
  avatar: string;
  isHost: boolean;
  lives: number;
  score: number;
  isEliminated: boolean;
  timeline: TimelineCard[];
  hasGuessedThisRound?: boolean;
  lastGuessCorrect?: boolean;
  instruments?: string[];
}

export interface Genre {
  id: number;
  name: string;
  slug: string;
  icon: string;
}

export type GameMode = 'pass_and_play' | 'royal_rumble';
export type RumbleVariant = 'survival' | 'race';
export type RoomStatus = 'waiting' | 'playing' | 'round_active' | 'round_trivia_extra' | 'round_result' | 'finished';

export interface RoomState {
  code: string;
  gameMode: GameMode;
  rumbleVariant: RumbleVariant;
  maxPlayers: number;
  initialLives: number;
  targetCards: number;
  selectedGenreId: number | null;
  status: RoomStatus;
  currentRound: number;
  currentSong: (Song & { preview_url: string; cover_url: string }) | null;
  roundTimeLeft: number;
  players: Record<string, RemotePlayer>;
  hostSocketId?: string;
  playedSongIds: number[];
  winner?: RemotePlayer | null;
}
