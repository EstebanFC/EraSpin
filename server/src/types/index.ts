export interface Song {
  id: number;
  title: string;
  artist: string;
  release_year: number;
  api_provider: 'itunes' | 'deezer';
  external_track_id: string;
  preview_url?: string | null;
  cover_url?: string | null;
  difficulty: number;
  is_active: boolean;
}

export interface TimelineCard {
  song_id: number;
  title: string;
  artist: string;
  year: number;
  cover_url?: string | null;
}

export interface Player {
  id: number | string;
  userId?: number;
  socketId?: string;
  nickname: string;
  avatar: string;
  avatarEffect?: string | null;
  nameStyle?: string | null;
  title?: string | null;
  frame?: string | null;
  isAlphaFounder?: boolean;
  isHost: boolean;
  lives: number;
  score: number;
  isEliminated: boolean;
  timeline: TimelineCard[];
  instruments?: string[];
  hasGuessedThisRound?: boolean;
  lastGuessCorrect?: boolean;
  canSteal?: boolean;
  sabotageTriggered?: boolean;
  teamName?: string;
  coopRole?: 'giver' | 'guesser';
}

export interface CursedDecadeInfo {
  name: string;
  start: number;
  end: number;
  badge: string;
}

export type GameMode = 'pass_and_play' | 'royal_rumble';
export type PartyGameMode = 
  | 'classic'
  | 'bomb'
  | 'steal'
  | 'cursed_decade'
  | 'coop_partners'
  | 'quantum_jump';

export type RumbleVariant =
  | 'survival'
  | 'race'
  | 'bomb'
  | 'steal'
  | 'cursed_decade'
  | 'coop_partners'
  | 'quantum_jump';
export type RoomStatus = 'waiting' | 'playing' | 'round_active' | 'round_trivia_extra' | 'round_result' | 'finished';
export type RoomAudioMode = 'host_only' | 'all_devices';
export type PartyChallengeMode = 'off' | 'family' | 'party';

export interface RoomState {
  code: string;
  gameMode: GameMode;
  rumbleVariant: RumbleVariant;
  audioMode?: RoomAudioMode;
  partyChallengeMode?: PartyChallengeMode;
  maxPlayers: number;
  initialLives: number;
  targetCards: number;
  selectedGenreId: number | null;
  selectedGenreIds?: number[] | null;
  minYear?: number | null;
  maxYear?: number | null;
  status: RoomStatus;
  currentRound: number;
  currentSong: (Song & { preview_url: string; cover_url: string }) | null;
  cursedDecade?: CursedDecadeInfo | null;
  roundTimeLeft: number;
  players: Record<string, Player>; // keyed by player nickname or id
  hostSocketId?: string;
  playedSongIds: number[];
  winner?: Player | null;
}
