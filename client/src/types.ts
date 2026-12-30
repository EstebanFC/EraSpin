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
  userId?: number;
  socketId: string;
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
  hasGuessedThisRound?: boolean;
  lastGuessCorrect?: boolean;
  instruments?: string[];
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

export interface Genre {
  id: number;
  name: string;
  slug: string;
  icon: string;
}

export type GameMode = 'pass_and_play' | 'royal_rumble';
export type PartyGameMode = 
  | 'classic'          // 💿 Clásico
  | 'bomb'             // 💣 Bomba de Tiempo (Speedrun 10s / Explota si fallas)
  | 'steal'            // ⚔️ Robo de Épocas (Duelos y robo de cartas)
  | 'cursed_decade'    // 🎯 La Década Prohibida (Sabotaje / botón especial)
  | 'coop_partners'    // 🎪 Pistas Cómplices (Co-op por Parejas)
  | 'quantum_jump';    // ⏳ El Salto Cuántico (Años ocultos / Memoria relativa)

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
  status: RoomStatus;
  currentRound: number;
  currentSong: (Song & { preview_url: string; cover_url: string }) | null;
  cursedDecade?: CursedDecadeInfo | null;
  roundTimeLeft: number;
  players: Record<string, RemotePlayer>;
  hostSocketId?: string;
  playedSongIds: number[];
  winner?: RemotePlayer | null;
}

export interface UserProfile {
  id: number;
  username: string;
  email?: string;
  tagCode: string;
  friendTag: string;
  displayName: string;
  avatar: string;
  xp: number;
  level: number;
  gamesPlayed: number;
  gamesWon: number;
  currentStreak: number;
  bestStreak: number;
  soloBestScore?: number;
  lastConnection?: string | null;
  hasPassword?: boolean;
  hasGoogle?: boolean;
  acceptFriendRequests?: boolean;
  equippedTitle?: string | null;
  equippedFrame?: string | null;
  equippedVinyl?: string | null;
  equippedNameStyle?: string | null;
  equippedConfetti?: string | null;
  equippedSfxPack?: string | null;
  equippedCardSkin?: string | null;
  avatarEffect?: string | null;
  isAlphaFounder?: boolean;
  coins?: number;
  gems?: number;
  loginStreak?: number;
  lastDailyClaimDate?: string | null;
  lastWheelSpinDate?: string | null;
  referralsCount?: number;
  entitlements?: string[];
  isAdmin?: boolean;
}

export type PresenceStatus = 'online' | 'in_game' | 'offline';

export interface FriendProfile extends UserProfile {
  friendshipId: number;
  presence: PresenceStatus;
  roomCode?: string | null;
}

export interface SearchUserResult extends UserProfile {
  presence: PresenceStatus;
  relationship: 'none' | 'friend' | 'incoming_pending' | 'outgoing_pending';
}

export interface MatchInvite {
  inviteId: number;
  roomCode: string;
  rumbleVariant: RumbleVariant;
  createdAt: string;
  sender: {
    id: number;
    username: string;
    tagCode?: string;
    friendTag?: string;
    displayName: string;
    avatar: string;
  };
}
