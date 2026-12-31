import { Server, Socket } from 'socket.io';
import { pool } from '../config/db.js';
import { RoomState, Player, TimelineCard, Song, RumbleVariant, CursedDecadeInfo, RoomAudioMode } from '../types/index.js';
import { generateRoomCode, isValidTimelinePlacement, insertCardIntoTimeline, isFuzzyMatch, normalizeString } from '../services/gameEngine.js';
import { fetchTrackFromiTunes, isAudioUrlAlive } from '../services/itunes.js';
import { verifyActiveSession, mapUserRow, touchUserLastConnection } from '../services/authService.js';
import { presenceStore, PresenceStatus } from '../services/presenceStore.js';
import { incrementMissionMetrics } from '../services/missionTracker.js';
import { getAppVersionPayload, isVersionSupported } from '../config/version.js';
import { sendPushToUser } from '../services/pushService.js';

async function notifyFriendsPresence(userId: number, status: PresenceStatus, roomCode?: string) {
  try {
    const [rows]: any = await pool.query(
      `SELECT CASE WHEN requester_id = ? THEN addressee_id ELSE requester_id END AS friend_id
       FROM friendships
       WHERE status = 'accepted' AND (requester_id = ? OR addressee_id = ?)`,
      [userId, userId, userId]
    );
    for (const row of rows) {
      presenceStore.emitToUser(row.friend_id, 'friend_status_changed', {
        userId,
        status,
        roomCode: status === 'in_game' ? roomCode : undefined,
      });
    }
  } catch {
    // Non-critical real-time broadcast failure
  }
}

async function recordMatchStats(room: RoomState) {
  try {
    const competing = Object.values(room.players).filter(
      (p) => p.userId && !(p.isHost && p.nickname === 'EraSpin TV')
    );
    if (competing.length === 0) return;

    const winnerUserId = room.winner?.userId;
    for (const p of competing) {
      const uid = p.userId!;
      const isWinner = winnerUserId ? uid === winnerUserId : false;
      const xpEarned = (isWinner ? 150 : 50) + Math.min(200, Math.floor((p.score || 0) / 5));
      const coinsEarned = isWinner ? 55 : 25;

      await pool.query(
        `UPDATE users
         SET games_played = games_played + 1,
             games_won = games_won + ?,
             xp = xp + ?,
             level = FLOOR((xp + ?) / 250) + 1,
             coins = coins + ?,
             current_streak = CASE WHEN ? = 1 THEN current_streak + 1 ELSE 0 END,
             best_streak = GREATEST(best_streak, CASE WHEN ? = 1 THEN current_streak + 1 ELSE best_streak END)
         WHERE id = ?`,
        [isWinner ? 1 : 0, xpEarned, xpEarned, coinsEarned, isWinner ? 1 : 0, isWinner ? 1 : 0, uid]
      );

      void incrementMissionMetrics(uid, {
        games_played: 1,
        ...(isWinner ? { games_won: 1 } : {}),
      });

      const [updatedRows]: any = await pool.query('SELECT * FROM users WHERE id = ? LIMIT 1', [uid]);
      if (updatedRows && updatedRows.length > 0) {
        presenceStore.emitToUser(uid, 'profile_updated', {
          user: mapUserRow(updatedRows[0], true),
          xpEarned,
          coinsEarned,
          won: isWinner,
        });
      }
    }
  } catch (err) {
    console.error('[recordMatchStats error]:', err);
  }
}

// In-memory active rooms for low-latency multiplayer sync
const activeRooms = new Map<string, RoomState>();
const roomTimers = new Map<string, NodeJS.Timeout>();
const roomPlayedKeys = new Map<string, Set<string>>();

function getSongKey(song: { title: string; artist: string }): string {
  return `${normalizeString(song.title)}|${normalizeString(song.artist)}`;
}

function getPlayedKeysSet(code: string): Set<string> {
  if (!roomPlayedKeys.has(code)) {
    roomPlayedKeys.set(code, new Set<string>());
  }
  return roomPlayedKeys.get(code)!;
}

async function fetchStarterSongsForRoom(room: RoomState, count: number): Promise<any[]> {
  let query = `
    SELECT DISTINCT s.id, s.title, s.artist, s.release_year, s.cover_url
    FROM songs s
  `;
  const activeGenreIds =
    Array.isArray(room.selectedGenreIds) && room.selectedGenreIds.length > 0
      ? room.selectedGenreIds.filter((g) => Number.isInteger(g) && g > 1)
      : room.selectedGenreId && room.selectedGenreId !== 1
        ? [room.selectedGenreId]
        : [];

  const params: any[] = [];
  const where: string[] = ["s.is_active = TRUE", "s.preview_url IS NOT NULL", "s.preview_url != ''"];

  if (activeGenreIds.length > 0) {
    query += ' INNER JOIN song_genres sg ON s.id = sg.song_id ';
    where.push(`sg.genre_id IN (${activeGenreIds.map(() => '?').join(',')})`);
    params.push(...activeGenreIds);
  }
  if (room.minYear) {
    where.push('s.release_year >= ?');
    params.push(room.minYear);
  }
  if (room.maxYear) {
    where.push('s.release_year <= ?');
    params.push(room.maxYear);
  }
  query += ` WHERE ${where.join(' AND ')}`;

  let [candidates]: any = await pool.query(query, params);
  if (candidates.length < count) {
    const [fallback]: any = await pool.query(
      "SELECT id, title, artist, release_year, cover_url FROM songs WHERE is_active = TRUE AND preview_url IS NOT NULL AND preview_url != ''"
    );
    candidates = [...candidates, ...fallback];
  }

  // Fisher-Yates shuffle
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = candidates[i];
    candidates[i] = candidates[j];
    candidates[j] = tmp;
  }

  const playedKeys = getPlayedKeysSet(room.code);
  const picked: any[] = [];
  const localKeys = new Set<string>();

  // First pass: prefer songs not played in previous matches of this room
  for (const s of candidates) {
    const k = getSongKey(s);
    if (!localKeys.has(k) && !playedKeys.has(k)) {
      localKeys.add(k);
      picked.push(s);
      if (picked.length >= count) break;
    }
  }

  // Second pass: if room exhausted category, fill with remaining unique songs
  if (picked.length < count) {
    for (const s of candidates) {
      const k = getSongKey(s);
      if (!localKeys.has(k)) {
        localKeys.add(k);
        picked.push(s);
        if (picked.length >= count) break;
      }
    }
  }

  return picked;
}

const CURSED_DECADES: CursedDecadeInfo[] = [
  { name: 'Años 60s & 70s', start: 1960, end: 1979, badge: '60s-70s 🎸' },
  { name: 'Años 80s', start: 1980, end: 1989, badge: '80s 🕹️' },
  { name: 'Años 90s', start: 1990, end: 1999, badge: '90s 📼' },
  { name: 'Años 2000s', start: 2000, end: 2009, badge: '2000s 💿' },
  { name: 'Años 2010s', start: 2010, end: 2019, badge: '2010s 📱' },
  { name: 'Años 2020s+', start: 2020, end: 2030, badge: '2020s+ ⚡' },
];

export function setupGameSockets(io: Server) {
  presenceStore.setIO(io);

  // Ensure MySQL rooms.rumble_variant supports all party modes seamlessly
  pool
    .query("ALTER TABLE rooms MODIFY COLUMN rumble_variant VARCHAR(40) DEFAULT 'survival'")
    .catch((err) => console.warn('[DB Migration] rumble_variant alter skipped/handled:', err.message));

  io.on('connection', (socket: Socket) => {
    const clientAppVersion =
      typeof socket.handshake.auth?.appVersion === 'string'
        ? socket.handshake.auth.appVersion
        : typeof socket.handshake.query?.appVersion === 'string'
        ? socket.handshake.query.appVersion
        : '';
    const versionOk = isVersionSupported(clientAppVersion);
    console.log(`[Socket] Connected: ${socket.id} (v${clientAppVersion || 'legacy'})`);

    if (!versionOk) {
      socket.emit('force_update_required', getAppVersionPayload());
    }

    // AUTH: Bind authenticated user session to this socket for presence & invites
    socket.on('auth_socket', async (payload: { token?: string }, callback) => {
      try {
        if (!payload?.token) {
          return callback && callback({ success: false, error: 'Token requerido' });
        }
        const verified = await verifyActiveSession(payload.token);
        if (!verified) {
          return callback && callback({ success: false, error: 'Sesión inválida' });
        }

        const userId = verified.user.id;
        socket.join(`user_${userId}`);
        const wasOffline = presenceStore.registerSocket(userId, socket.id);
        touchUserLastConnection(userId, true);

        if (wasOffline) {
          notifyFriendsPresence(userId, 'online');
        }

        if (typeof callback === 'function') {
          callback({ success: true, user: verified.user });
        }
      } catch {
        if (typeof callback === 'function') {
          callback({ success: false, error: 'Error al autenticar socket' });
        }
      }
    });

    // AUTH: Unbind user session on logout
    socket.on('logout_socket', () => {
      const res = presenceStore.unregisterSocket(socket.id);
      if (res) {
        touchUserLastConnection(res.userId, true);
        socket.leave(`user_${res.userId}`);
        if (res.wentOffline) {
          notifyFriendsPresence(res.userId, 'offline');
        }
      }
    });

    // SOCIAL: Send real-time 1-tap match invite to an accepted friend
    socket.on('send_match_invite', async (payload: { roomCode?: string; receiverId?: number }, callback) => {
      try {
        const senderId = presenceStore.getUserIdBySocket(socket.id);
        if (!senderId) {
          return callback && callback({ success: false, error: 'Debes iniciar sesión para invitar amigos' });
        }

        const roomCode = (payload?.roomCode || '').trim().toUpperCase();
        const receiverId = Number(payload?.receiverId);
        if (!roomCode || !receiverId || Number.isNaN(receiverId)) {
          return callback && callback({ success: false, error: 'Datos de invitación inválidos' });
        }

        const room = activeRooms.get(roomCode);
        if (!room || room.status === 'finished') {
          return callback && callback({ success: false, error: 'La sala ya no está activa' });
        }

        // Verify friendship exists and is accepted
        const [friendship]: any = await pool.query(
          `SELECT id FROM friendships
           WHERE status = 'accepted'
             AND ((requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?))
           LIMIT 1`,
          [senderId, receiverId, receiverId, senderId]
        );
        if (!friendship || friendship.length === 0) {
          return callback && callback({ success: false, error: 'Solo puedes invitar a tus amigos' });
        }

        const [senderRows]: any = await pool.query(
          'SELECT id, username, tag_code, display_name, avatar FROM users WHERE id = ? LIMIT 1',
          [senderId]
        );
        if (!senderRows || senderRows.length === 0) {
          return callback && callback({ success: false, error: 'Usuario no encontrado' });
        }
        const sender = senderRows[0];

        const [insertRes]: any = await pool.query(
          `INSERT INTO match_invites (room_code, sender_id, receiver_id, rumble_variant, status)
           VALUES (?, ?, ?, ?, 'pending')`,
          [roomCode, senderId, receiverId, room.rumbleVariant]
        );

        const invitePayload = {
          inviteId: insertRes.insertId,
          roomCode,
          rumbleVariant: room.rumbleVariant,
          createdAt: new Date().toISOString(),
          sender: {
            id: sender.id,
            username: sender.username,
            tagCode: sender.tag_code,
            friendTag: `${sender.username}#${sender.tag_code}`,
            displayName: sender.display_name,
            avatar: sender.avatar || '🎵',
          },
        };

        presenceStore.emitToUser(receiverId, 'match_invite_received', invitePayload);

        // Also send an OS Push Notification so the friend gets alerted even if offline or app is closed!
        void sendPushToUser(receiverId, {
          title: '🎮 ¡Te invitaron a EraSpin Live!',
          body: `${sender.display_name} te invitó a la sala ${roomCode}. Toca para unirte ahora.`,
          channelId: 'eraspin_invites',
          data: {
            type: 'match_invite',
            roomCode,
            inviteId: String(insertRes.insertId),
          },
        });

        if (typeof callback === 'function') {
          callback({ success: true, invite: invitePayload });
        }
      } catch (err: any) {
        console.error('[send_match_invite error]:', err);
        if (typeof callback === 'function') {
          callback({ success: false, error: 'No se pudo enviar la invitación' });
        }
      }
    });

    // SOCIAL: Respond to a match invite (accept / decline)
    socket.on('respond_match_invite', async (payload: { inviteId?: number; action?: 'accept' | 'decline' }, callback) => {
      try {
        const userId = presenceStore.getUserIdBySocket(socket.id);
        if (!userId) return callback && callback({ success: false, error: 'No autenticado' });
        const inviteId = Number(payload?.inviteId);
        if (!inviteId || (payload.action !== 'accept' && payload.action !== 'decline')) {
          return callback && callback({ success: false, error: 'Datos inválidos' });
        }
        const nextStatus = payload.action === 'accept' ? 'accepted' : 'declined';
        await pool.query(
          'UPDATE match_invites SET status = ? WHERE id = ? AND receiver_id = ?',
          [nextStatus, inviteId, userId]
        );
        if (typeof callback === 'function') callback({ success: true });
      } catch {
        if (typeof callback === 'function') callback({ success: false });
      }
    });

    // ROOM: Explicit leave room (clears in_game status cleanly)
    socket.on('leave_room', (payload: { code?: string }) => {
      const code = payload?.code?.trim().toUpperCase();
      if (code) {
        const room = activeRooms.get(code);
        if (room && room.players[socket.id]) {
          delete room.players[socket.id];
          socket.leave(code);
          if (room.hostSocketId === socket.id) {
            const remaining = Object.values(room.players);
            if (remaining.length > 0) {
              remaining[0].isHost = true;
              room.hostSocketId = remaining[0].socketId;
              io.to(code).emit('room_updated', room);
            } else {
              if (roomTimers.has(code)) {
                clearInterval(roomTimers.get(code)!);
                roomTimers.delete(code);
              }
              activeRooms.delete(code);
              roomPlayedKeys.delete(code);
            }
          } else {
            io.to(code).emit('room_updated', room);
          }
        }
      }
      const userId = presenceStore.getUserIdBySocket(socket.id);
      if (userId) {
        presenceStore.setUserGameStatus(userId, 'online');
        notifyFriendsPresence(userId, 'online');
      }
    });

    // HOST: Create a new room
    socket.on('create_room', async (payload: {
      gameMode?: 'royal_rumble';
      rumbleVariant?: RumbleVariant;
      audioMode?: RoomAudioMode;
      partyChallengeMode?: 'off' | 'family' | 'party';
      initialLives?: number;
      targetCards?: number;
      selectedGenreId?: number | null;
      selectedGenreIds?: number[] | null;
      minYear?: number | null;
      maxYear?: number | null;
      hostNickname?: string;
      avatar?: string;
      avatarEffect?: string | null;
      nameStyle?: string | null;
      title?: string | null;
      frame?: string | null;
      isAlphaFounder?: boolean;
    }, callback) => {
      try {
        if (!versionOk) {
          const vp = getAppVersionPayload();
          socket.emit('force_update_required', vp);
          return callback && callback({
            success: false,
            code: 'UPDATE_REQUIRED',
            error: `Tu versión de EraSpin ya no es compatible. Actualiza a v${vp.latestVersion} para jugar.`,
          });
        }
        const code = generateRoomCode();
        const rumbleVariant: RumbleVariant = payload.rumbleVariant || 'survival';
        const audioMode: RoomAudioMode = payload.audioMode === 'all_devices' ? 'all_devices' : 'host_only';
        const partyChallengeMode: 'off' | 'family' | 'party' =
          payload.partyChallengeMode === 'family' || payload.partyChallengeMode === 'party'
            ? payload.partyChallengeMode
            : 'off';
        const initialLives = payload.initialLives || 3;
        const targetCards = payload.targetCards || 10;
        const selectedGenreIds = Array.isArray(payload.selectedGenreIds)
          ? Array.from(new Set(payload.selectedGenreIds.map(Number).filter((g) => Number.isInteger(g) && g > 1)))
          : [];
        const selectedGenreId =
          selectedGenreIds.length === 1
            ? selectedGenreIds[0]
            : selectedGenreIds.length > 1
              ? null
              : payload.selectedGenreId || null;
        const minYear =
          payload.minYear && payload.minYear >= 1950 && payload.minYear <= 2030 ? Number(payload.minYear) : null;
        const maxYear =
          payload.maxYear && payload.maxYear >= 1950 && payload.maxYear <= 2030 ? Number(payload.maxYear) : null;
        const hostNickname = payload.hostNickname || 'Host';
        const hostAvatar = payload.avatar || '👑';
        const hostAvatarEffect = typeof payload.avatarEffect === 'string' ? payload.avatarEffect.trim().slice(0, 24) || null : null;
        const hostNameStyle = typeof payload.nameStyle === 'string' ? payload.nameStyle.trim().slice(0, 24) || null : null;
        const hostTitle = typeof payload.title === 'string' ? payload.title.trim().slice(0, 38) || null : null;
        const hostFrame = typeof payload.frame === 'string' ? payload.frame.trim().slice(0, 32) || null : null;
        const hostAlpha = Boolean(payload.isAlphaFounder);

        // Insert into MySQL (fallback to survival if column is still strict ENUM)
        let roomId = 0;
        try {
          const [res]: any = await pool.query(
            `INSERT INTO rooms (code, game_mode, rumble_variant, initial_lives, target_cards, selected_genre_id, status)
             VALUES (?, 'royal_rumble', ?, ?, ?, ?, 'waiting')`,
            [code, rumbleVariant, initialLives, targetCards, selectedGenreId]
          );
          roomId = res.insertId;
        } catch (dbErr) {
          const dbFallbackVariant = rumbleVariant === 'race' ? 'race' : 'survival';
          const [res]: any = await pool.query(
            `INSERT INTO rooms (code, game_mode, rumble_variant, initial_lives, target_cards, selected_genre_id, status)
             VALUES (?, 'royal_rumble', ?, ?, ?, ?, 'waiting')`,
            [code, dbFallbackVariant, initialLives, targetCards, selectedGenreId]
          );
          roomId = res.insertId;
        }

        const hostUserId = presenceStore.getUserIdBySocket(socket.id);
        const hostPlayer: Player = {
          id: `host_${socket.id}`,
          userId: hostUserId,
          socketId: socket.id,
          nickname: hostNickname,
          avatar: hostAvatar,
          avatarEffect: hostAvatarEffect,
          nameStyle: hostNameStyle,
          title: hostTitle,
          frame: hostFrame,
          isAlphaFounder: hostAlpha,
          isHost: true,
          lives: initialLives,
          score: 0,
          isEliminated: false,
          timeline: [],
          instruments: [],
        };

        const roomState: RoomState = {
          code,
          gameMode: 'royal_rumble',
          rumbleVariant,
          audioMode,
          partyChallengeMode,
          maxPlayers: 16,
          initialLives,
          targetCards,
          selectedGenreId,
          selectedGenreIds: selectedGenreIds.length > 0 ? selectedGenreIds : null,
          minYear,
          maxYear,
          status: 'waiting',
          currentRound: 0,
          currentSong: null,
          cursedDecade: null,
          roundTimeLeft: rumbleVariant === 'bomb' ? 10 : 25,
          players: { [socket.id]: hostPlayer },
          hostSocketId: socket.id,
          playedSongIds: [],
        };

        activeRooms.set(code, roomState);
        socket.join(code);

        if (hostUserId) {
          presenceStore.setUserGameStatus(hostUserId, 'in_game', code);
          notifyFriendsPresence(hostUserId, 'in_game', code);
        }

        console.log(`[Room Created] Code: ${code} by Host ${socket.id}`);

        if (typeof callback === 'function') {
          callback({ success: true, room: roomState, roomId });
        }
      } catch (err: any) {
        console.error('[create_room error]:', err);
        if (typeof callback === 'function') {
          callback({ success: false, error: err.message });
        }
      }
    });

    // PLAYER: Join an existing room
    socket.on('join_room', async (payload: {
      code: string;
      nickname: string;
      avatar?: string;
      avatarEffect?: string | null;
      nameStyle?: string | null;
      title?: string | null;
      frame?: string | null;
      isAlphaFounder?: boolean;
    }, callback) => {
      try {
        if (!versionOk) {
          const vp = getAppVersionPayload();
          socket.emit('force_update_required', vp);
          return callback && callback({
            success: false,
            code: 'UPDATE_REQUIRED',
            error: `Tu versión de EraSpin ya no es compatible. Actualiza a v${vp.latestVersion} para entrar a salas.`,
          });
        }
        const code = payload.code.trim().toUpperCase();
        let roomState = activeRooms.get(code);

        if (!roomState) {
          // Check if exists in MySQL
          const [rooms]: any = await pool.query('SELECT * FROM rooms WHERE code = ?', [code]);
          if (rooms.length === 0) {
            return callback && callback({ success: false, error: 'Sala no encontrada' });
          }
          const r = rooms[0];
          roomState = {
            code,
            gameMode: r.game_mode,
            rumbleVariant: r.rumble_variant,
            maxPlayers: r.max_players,
            initialLives: r.initial_lives,
            targetCards: r.target_cards,
            selectedGenreId: r.selected_genre_id,
            status: r.status,
            currentRound: r.round_number,
            currentSong: null,
            roundTimeLeft: 25,
            players: {},
            playedSongIds: [],
          };
          activeRooms.set(code, roomState);
        }

        const joinedUserId = presenceStore.getUserIdBySocket(socket.id);
        const normNick = payload.nickname.trim().toLowerCase();

        // Always rebind existing player on reconnect (by userId or nickname) in any non-finished status
        const existingPlayer = Object.values(roomState.players).find(
          (p) =>
            !p.isHost &&
            ((joinedUserId && p.userId && p.userId === joinedUserId) ||
              p.nickname.trim().toLowerCase() === normNick)
        );
        if (existingPlayer && roomState.status !== 'finished') {
          const oldId = existingPlayer.socketId || '';
          if (oldId && oldId !== socket.id) {
            delete roomState.players[oldId];
          }
          existingPlayer.socketId = socket.id;
          existingPlayer.id = socket.id;
          roomState.players[socket.id] = existingPlayer;
          socket.join(code);
          if (joinedUserId) {
            presenceStore.setUserGameStatus(joinedUserId, 'in_game', code);
            notifyFriendsPresence(joinedUserId, 'in_game', code);
          }
          io.to(code).emit('room_updated', roomState);
          console.log(`[Player Reconnected] ${existingPlayer.nickname} (${socket.id}) to ${code}`);
          return callback && callback({ success: true, room: roomState, player: existingPlayer });
        }

        if (roomState.status !== 'waiting') {
          return callback && callback({ success: false, error: 'La partida ya comenzó' });
        }

        // Enforce 16-player limit for joined players
        const joinedPlayersCount = Object.values(roomState.players).filter(p => !p.isHost).length;
        if (joinedPlayersCount >= (roomState.maxPlayers || 16)) {
          return callback && callback({ success: false, error: 'La sala alcanzó el límite máximo de 16 jugadores' });
        }

        // Add player
        const playerAvatarEffect = typeof payload.avatarEffect === 'string' ? payload.avatarEffect.trim().slice(0, 24) || null : null;
        const playerNameStyle = typeof payload.nameStyle === 'string' ? payload.nameStyle.trim().slice(0, 24) || null : null;
        const playerTitle = typeof payload.title === 'string' ? payload.title.trim().slice(0, 38) || null : null;
        const playerFrame = typeof payload.frame === 'string' ? payload.frame.trim().slice(0, 32) || null : null;
        const playerAlpha = Boolean(payload.isAlphaFounder);
        const player: Player = {
          id: socket.id,
          userId: joinedUserId,
          socketId: socket.id,
          nickname: payload.nickname.trim(),
          avatar: payload.avatar || '🎵',
          avatarEffect: playerAvatarEffect,
          nameStyle: playerNameStyle,
          title: playerTitle,
          frame: playerFrame,
          isAlphaFounder: playerAlpha,
          isHost: false,
          lives: roomState.initialLives,
          score: 0,
          isEliminated: false,
          timeline: [],
          instruments: [],
        };

        roomState.players[socket.id] = player;
        socket.join(code);

        if (joinedUserId) {
          presenceStore.setUserGameStatus(joinedUserId, 'in_game', code);
          notifyFriendsPresence(joinedUserId, 'in_game', code);
        }

        console.log(`[Player Joined] ${player.nickname} (${socket.id}) to ${code}`);

        // Broadcast to room
        io.to(code).emit('room_updated', roomState);

        if (typeof callback === 'function') {
          callback({ success: true, room: roomState, player });
        }
      } catch (err: any) {
        console.error('[join_room error]:', err);
        if (typeof callback === 'function') {
          callback({ success: false, error: err.message });
        }
      }
    });

    // HOST: Rebind host socket seamlessly after a brief network/tab reconnect
    socket.on('rejoin_host', (payload: { code?: string }, callback) => {
      try {
        const code = (payload?.code || '').trim().toUpperCase();
        const room = activeRooms.get(code);
        if (!room) {
          return callback && callback({ success: false, error: 'Sala no encontrada' });
        }

        const existingHost =
          (room.hostSocketId && room.players[room.hostSocketId]) ||
          Object.values(room.players).find((p) => p.isHost);

        if (existingHost) {
          const oldId = existingHost.socketId || room.hostSocketId || '';
          if (oldId && oldId !== socket.id) {
            delete room.players[oldId];
          }
          existingHost.socketId = socket.id;
          existingHost.id = socket.id;
          room.players[socket.id] = existingHost;
        }

        room.hostSocketId = socket.id;
        socket.join(code);
        io.to(code).emit('room_updated', room);
        console.log(`[Host Reconnected] Rebound host to ${socket.id} in room ${code}`);

        if (typeof callback === 'function') {
          callback({ success: true, room });
        }
      } catch (err: any) {
        if (typeof callback === 'function') {
          callback({ success: false, error: err?.message || 'Error reconectando anfitrión' });
        }
      }
    });

    // HOST: Start game
    socket.on('start_game', async (payload: { code: string }, callback) => {
      try {
        const room = activeRooms.get(payload.code);
        if (!room) return callback && callback({ success: false, error: 'Sala no existe' });
        if (room.hostSocketId !== socket.id) return callback && callback({ success: false, error: 'No eres el anfitrión' });

        // Deal 1 initial revealed card (from the selected category, deduplicated!) to each player
        const playerIds = Object.keys(room.players);
        const starterSongs = await fetchStarterSongsForRoom(room, playerIds.length);
        const playedKeys = getPlayedKeysSet(room.code);

        let i = 0;
        for (const pid of playerIds) {
          const starter = starterSongs[i % starterSongs.length];
          i++;
          room.players[pid].timeline = [{
            song_id: starter.id,
            title: starter.title,
            artist: starter.artist,
            year: starter.release_year,
            cover_url: starter.cover_url
          }];
          room.playedSongIds.push(starter.id);
          playedKeys.add(getSongKey(starter));
        }

        // In Co-op Partners mode, automatically assign players into teams of 2 (up to 8 teams = 16 players)
        if (room.rumbleVariant === 'coop_partners') {
          const competingPlayers = Object.values(room.players).filter(
            (p) => !(p.isHost && p.nickname === 'EraSpin TV')
          );
          const teamColors = ['🟢', '🔵', '🟣', '🟠', '🟡', '🔴', '🩵', '🩷'];
          competingPlayers.forEach((p, idx) => {
            const teamNum = Math.floor(idx / 2) + 1;
            const color = teamColors[(teamNum - 1) % teamColors.length];
            p.teamName = `${color} Equipo ${teamNum}`;
            p.coopRole = idx % 2 === 0 ? 'giver' : 'guesser';
          });
        }

        room.status = 'playing';
        room.currentRound = 0;

        await pool.query('UPDATE rooms SET status = "playing" WHERE code = ?', [room.code]);

        io.to(room.code).emit('game_started', room);

        if (typeof callback === 'function') {
          callback({ success: true, room });
        }
      } catch (err: any) {
        console.error('[start_game error]:', err);
        if (typeof callback === 'function') callback({ success: false, error: err.message });
      }
    });

    // HOST: Play Round (Unlocks audio and starts synchronized 25s timer)
    socket.on('host_play_round', async (payload: { code: string }, callback) => {
      try {
        const room = activeRooms.get(payload.code);
        if (!room) return callback && callback({ success: false, error: 'Sala no existe' });
        if (room.hostSocketId !== socket.id) return callback && callback({ success: false, error: 'Solo el anfitrión puede iniciar la ronda' });

        // Select an unplayed song strictly from the chosen category (deduplicated by ID and normalized title|artist!)
        const playedKeys = getPlayedKeysSet(room.code);

        const activeGenreIds =
          Array.isArray(room.selectedGenreIds) && room.selectedGenreIds.length > 0
            ? room.selectedGenreIds.filter((g) => Number.isInteger(g) && g > 1)
            : room.selectedGenreId && room.selectedGenreId !== 1
              ? [room.selectedGenreId]
              : [];

        const buildCategoryQuery = (excludePlayedIds: boolean, includeYears = true) => {
          let q = "SELECT * FROM songs WHERE is_active = TRUE AND preview_url IS NOT NULL AND preview_url != ''";
          const p: any[] = [];
          if (excludePlayedIds && room.playedSongIds.length > 0) {
            q += ` AND id NOT IN (${room.playedSongIds.map(() => '?').join(',')})`;
            p.push(...room.playedSongIds);
          }
          if (activeGenreIds.length > 0) {
            q += ` AND id IN (SELECT song_id FROM song_genres WHERE genre_id IN (${activeGenreIds.map(() => '?').join(',')}))`;
            p.push(...activeGenreIds);
          }
          if (includeYears && room.minYear) {
            q += ' AND release_year >= ?';
            p.push(room.minYear);
          }
          if (includeYears && room.maxYear) {
            q += ' AND release_year <= ?';
            p.push(room.maxYear);
          }
          return { q, p };
        };

        let { q, p } = buildCategoryQuery(true, true);
        let [candidateRows]: any = await pool.query(q, p);

        // Filter out any song whose normalized title+artist was already played in this room
        let freshCandidates = candidateRows.filter((s: any) => !playedKeys.has(getSongKey(s)));

        if (freshCandidates.length === 0 && (room.minYear || room.maxYear)) {
          // If decade+genre slice ran dry, relax decade filter first while staying in same genre(s)
          const relaxed = buildCategoryQuery(true, false);
          [candidateRows] = await pool.query(relaxed.q, relaxed.p);
          freshCandidates = candidateRows.filter((s: any) => !playedKeys.has(getSongKey(s)));
        }

        if (freshCandidates.length === 0) {
          // Entire category has been played — reset history for this room and stay within the SAME category!
          room.playedSongIds = [];
          playedKeys.clear();
          const resetQ = buildCategoryQuery(false, true);
          [candidateRows] = await pool.query(resetQ.q, resetQ.p);
          freshCandidates = candidateRows;
          if (freshCandidates.length === 0) {
            const resetNoYear = buildCategoryQuery(false, false);
            [freshCandidates] = await pool.query(resetNoYear.q, resetNoYear.p);
          }
          if (freshCandidates.length === 0) {
            [freshCandidates] = await pool.query(
              "SELECT * FROM songs WHERE is_active = TRUE AND preview_url IS NOT NULL AND preview_url != ''"
            );
          }
        }

        const song = freshCandidates[Math.floor(Math.random() * freshCandidates.length)];
        room.playedSongIds.push(song.id);
        playedKeys.add(getSongKey(song));

        // Ensure preview and cover are ready and alive
        const isAlive = song.preview_url ? await isAudioUrlAlive(song.preview_url) : false;
        if (!isAlive || !song.preview_url || !song.cover_url) {
          const fresh = await fetchTrackFromiTunes(song.external_track_id, song.title, song.artist);
          if (fresh) {
            song.preview_url = fresh.previewUrl || song.preview_url;
            song.cover_url = fresh.artworkUrl600 || fresh.artworkUrl100 || song.cover_url;
            // Heal database row
            pool.query('UPDATE songs SET preview_url = ?, cover_url = ? WHERE id = ?', [
              song.preview_url,
              song.cover_url,
              song.id,
            ]).catch(() => {});
          }
        }

        const isBombMode = room.rumbleVariant === 'bomb';
        const roundDuration = isBombMode ? 10 : 25;

        room.currentSong = song;
        room.currentRound += 1;
        room.status = 'round_active';
        room.roundTimeLeft = roundDuration;

        // Pick a random Cursed Decade each round in 'cursed_decade' mode
        if (room.rumbleVariant === 'cursed_decade') {
          room.cursedDecade = CURSED_DECADES[Math.floor(Math.random() * CURSED_DECADES.length)];
        } else {
          room.cursedDecade = null;
        }

        // Reset round guess status for all players
        for (const p of Object.values(room.players)) {
          p.hasGuessedThisRound = false;
          p.sabotageTriggered = false;
          p.canSteal = false;
          (p as any).wonInstrumentThisRound = false;
          (p as any).guessedTitleThisRound = false;
          (p as any).guessedArtistThisRound = false;
          delete p.lastGuessCorrect;
          (p as any).currentGuessIndex = undefined;

          // Alternate roles between giver/guesser each round in Co-op Partners
          if (room.rumbleVariant === 'coop_partners' && room.currentRound > 1 && p.coopRole) {
            p.coopRole = p.coopRole === 'giver' ? 'guesser' : 'giver';
          }
        }

        // Send audio to Host socket (with fallback song info)
        socket.emit('play_audio_host', {
          previewUrl: song.preview_url,
          duration: isBombMode ? 10 : 30,
          title: song.title,
          artist: song.artist,
        });

        // If room is configured for all devices, broadcast spoiler-free audio to every other player too!
        if (room.audioMode === 'all_devices') {
          socket.to(room.code).emit('play_audio_room', {
            previewUrl: song.preview_url,
            duration: isBombMode ? 10 : 30,
          });
        }

        // Broadcast to all players that round started (WITHOUT song title/year/cover)
        io.to(room.code).emit('round_started', {
          roundNumber: room.currentRound,
          duration: roundDuration,
          rumbleVariant: room.rumbleVariant,
          cursedDecade: room.cursedDecade,
          mysterySong: {
            id: song.id
          }
        });
        io.to(room.code).emit('room_updated', room);

        // Start Countdown (10s in Bomb mode, 25s in other modes)
        if (roomTimers.has(room.code)) {
          clearInterval(roomTimers.get(room.code)!);
        }

        const timer = setInterval(() => {
          room.roundTimeLeft -= 1;
          io.to(room.code).emit('timer_tick', { timeLeft: room.roundTimeLeft });

          // Check if time up or all active competing players guessed
          const activePlayers = Object.values(room.players).filter(
            (p) => !p.isEliminated && !(p.isHost && p.nickname === 'EraSpin TV')
          );
          const allGuessed = activePlayers.length > 0 && activePlayers.every(p => p.hasGuessedThisRound);

          if (room.roundTimeLeft <= 0 || allGuessed) {
            clearInterval(timer);
            roomTimers.delete(room.code);
            if (isBombMode) {
              // Bomb mode has NO extra trivia time — evaluate immediately!
              evaluateRound(io, room);
            } else {
              // Move into Trivia Extra Time (+25s) before final reveal!
              startTriviaExtraPhase(io, room);
            }
          }
        }, 1000);

        roomTimers.set(room.code, timer);

        if (typeof callback === 'function') callback({ success: true });
      } catch (err: any) {
        console.error('[host_play_round error]:', err);
        if (typeof callback === 'function') callback({ success: false, error: err.message });
      }
    });

    // HOST/TV: Skip directly to evaluate round (skip extra trivia countdown)
    socket.on('skip_to_evaluate', (payload: { code: string }) => {
      const room = activeRooms.get(payload.code);
      if (!room || (room.status !== 'round_active' && room.status !== ('round_trivia_extra' as any))) return;
      if (roomTimers.has(room.code)) {
        clearInterval(roomTimers.get(room.code)!);
        roomTimers.delete(room.code);
      }
      evaluateRound(io, room);
    });

    // PLAYER: Submit chronological guess (can be updated repeatedly before evaluation)
    socket.on('submit_guess', (payload: { code: string; targetIndex: number }) => {
      const room = activeRooms.get(payload.code);
      if (!room || (room.status !== 'round_active' && room.status !== ('round_trivia_extra' as any))) return;

      const player = room.players[socket.id];
      if (!player || player.isEliminated) return;

      player.hasGuessedThisRound = true;
      (player as any).currentGuessIndex = payload.targetIndex;

      // Broadcast update so everyone sees player locked in
      io.to(room.code).emit('player_locked_in', {
        nickname: player.nickname,
        socketId: socket.id
      });
      io.to(room.code).emit('room_updated', room);
    });

    // PLAYER: Guess Trivia (Requires BOTH Song Title AND Artist >= 95% each to win 1 instrument — ALL OR NOTHING!)
    socket.on('guess_trivia', (payload: { code: string; title?: string; artist?: string }, callback) => {
      const room = activeRooms.get(payload.code);
      if (!room || !room.currentSong || (room.status !== 'round_active' && room.status !== ('round_trivia_extra' as any))) {
        return callback && callback({ success: false, error: 'Ronda no activa' });
      }
      const player = room.players[socket.id] as any;
      if (!player || player.isEliminated) {
        return callback && callback({ success: false, error: 'Jugador no disponible' });
      }

      if (player.wonInstrumentThisRound) {
        return callback && callback({ success: false, error: 'Ya ganaste el instrumento de esta canción' });
      }

      const titleText = (payload.title || '').trim();
      const artistText = (payload.artist || '').trim();

      if (!titleText || !artistText) {
        return callback && callback({
          success: false,
          error: 'Debes escribir tanto el nombre de la canción como el del artista (los 2 o nada).'
        });
      }

      const INSTRUMENTS = ['🎸', '🥁', '🎷', '🎹', '🎺', '🪕', '🎤'];
      const titleRes = isFuzzyMatch(titleText, room.currentSong.title, 0.95);
      const artistRes = isFuzzyMatch(artistText, room.currentSong.artist, 0.95);

      if (titleRes.isMatch && artistRes.isMatch) {
        player.wonInstrumentThisRound = true;
        player.guessedTitleThisRound = true;
        player.guessedArtistThisRound = true;
        if (!player.instruments) player.instruments = [];
        const gained = INSTRUMENTS[Math.floor(Math.random() * INSTRUMENTS.length)];
        player.instruments.push(gained);

        if (room.rumbleVariant === 'steal') {
          player.canSteal = true;
        }

        // Survival / Bomb mode: reaching 3 instruments while missing a life automatically recovers +1 life!
        let recoveredLife = false;
        if (
          (room.rumbleVariant === 'survival' || room.rumbleVariant === 'bomb') &&
          player.instruments.length >= 3 &&
          player.lives < room.initialLives
        ) {
          player.instruments = player.instruments.slice(3);
          player.lives += 1;
          recoveredLife = true;
        }

        // Broadcast real-time announcement to ALL players, Host, and TV in the room (spoiler-free!)
        if (recoveredLife) {
          io.to(room.code).emit('instrument_awarded', {
            id: `${Date.now()}_heal_${socket.id}`,
            playerName: player.nickname,
            avatar: player.avatar,
            type: 'heal',
            typeName: '❤️ ¡+1 Vida Recuperada!',
            instrument: '❤️',
            matchedAnswer: `¡${player.nickname} juntó 3 instrumentos y recuperó 1 vida! (${player.lives} ❤️)`,
          });
        } else {
          io.to(room.code).emit('instrument_awarded', {
            id: `${Date.now()}_${socket.id}`,
            playerName: player.nickname,
            avatar: player.avatar,
            type: 'both',
            typeName: 'Canción y Artista',
            instrument: gained,
            matchedAnswer: `¡${player.nickname} acertó ambos al 95%+ y ganó un ${gained}!`,
          });
        }

        io.to(room.code).emit('room_updated', room);
        return callback && callback({
          success: true,
          matched: true,
          instrument: gained,
          recoveredLife,
          titleSimilarity: titleRes.similarity,
          artistSimilarity: artistRes.similarity,
          message: recoveredLife
            ? `¡Increíble! Acertaste ambos (${titleRes.similarity}% / ${artistRes.similarity}%), completaste 3 instrumentos y recuperaste +1 ❤️ (${player.lives} vidas)!`
            : `¡Brutal! Acertaste Canción (${titleRes.similarity}%) y Artista (${artistRes.similarity}%). ¡Ganaste un ${gained}!`
        });
      } else {
        const titleStatus = titleRes.isMatch ? `✓ ${titleRes.similarity}%` : `✗ ${titleRes.similarity}%`;
        const artistStatus = artistRes.isMatch ? `✓ ${artistRes.similarity}%` : `✗ ${artistRes.similarity}%`;
        return callback && callback({
          success: true,
          matched: false,
          titleMatch: titleRes.isMatch,
          artistMatch: artistRes.isMatch,
          titleSimilarity: titleRes.similarity,
          artistSimilarity: artistRes.similarity,
          message: `Canción: ${titleStatus} • Artista: ${artistStatus}. ¡Debes acertar AMBOS (≥95% c/u) para ganar 1 instrumento!`
        });
      }
    });

    // PLAYER: Use Wildcard (Consumes 3 instruments to automatically place card in correct slot)
    socket.on('use_wildcard', (payload: { code: string }, callback) => {
      const room = activeRooms.get(payload.code);
      if (!room || !room.currentSong || room.status !== 'round_active') {
        return callback && callback({ success: false, error: 'Ronda no activa' });
      }
      const player = room.players[socket.id];
      if (!player || !player.instruments || player.instruments.length < 3) {
        return callback && callback({ success: false, error: 'Necesitas al menos 3 instrumentos' });
      }

      // Deduct 3 instruments
      player.instruments = player.instruments.slice(3);

      // Find correct placement
      const year = room.currentSong.release_year;
      let targetIdx = 0;
      while (targetIdx < player.timeline.length && player.timeline[targetIdx].year <= year) {
        targetIdx++;
      }

      player.hasGuessedThisRound = true;
      (player as any).currentGuessIndex = targetIdx;

      io.to(room.code).emit('player_locked_in', { nickname: player.nickname, socketId: socket.id });
      io.to(room.code).emit('room_updated', room);

      // Check if all players guessed
      const activePlayers = Object.values(room.players).filter(p => !p.isEliminated);
      if (activePlayers.every(p => p.hasGuessedThisRound)) {
        if (roomTimers.has(room.code)) {
          clearInterval(roomTimers.get(room.code)!);
          roomTimers.delete(room.code);
        }
        evaluateRound(io, room);
      }

      return callback && callback({ success: true, message: '¡Comodín aplicado con éxito!' });
    });

    // PLAYER: Use Clue (Consumes 3 instruments to get a random decade/year hint)
    socket.on('use_clue', (payload: { code: string }, callback) => {
      const room = activeRooms.get(payload.code);
      if (!room || !room.currentSong || room.status !== 'round_active') {
        return callback && callback({ success: false, error: 'Ronda no activa' });
      }
      const player = room.players[socket.id];
      if (!player || !player.instruments || player.instruments.length < 3) {
        return callback && callback({ success: false, error: 'Necesitas al menos 3 instrumentos' });
      }

      player.instruments = player.instruments.slice(3);
      const year = room.currentSong.release_year;
      const decade = Math.floor(year / 10) * 10;
      const hints = [
        `Década: Esta canción fue lanzada en los años ${decade}s (entre ${decade} y ${decade + 9}).`,
        `El año de lanzamiento es ${year % 2 === 0 ? 'un número PAR' : 'un número IMPAR'}.`,
        `El nombre del artista empieza con la letra "${room.currentSong.artist.charAt(0).toUpperCase()}".`,
        `Rango temporal: Salió entre ${year - 3} y ${year + 3}.`,
      ];
      const hint = hints[Math.floor(Math.random() * hints.length)];
      io.to(room.code).emit('room_updated', room);
      return callback && callback({ success: true, hint });
    });

    // PLAYER: Trigger Sabotage in Cursed Decade mode
    socket.on('trigger_sabotage', (payload: { code: string }, callback) => {
      const room = activeRooms.get(payload.code);
      if (!room || room.rumbleVariant !== 'cursed_decade' || (room.status !== 'round_active' && room.status !== ('round_trivia_extra' as any))) {
        return callback && callback({ success: false, error: 'Sabotaje no disponible en este momento' });
      }
      const player = room.players[socket.id];
      if (!player || player.isEliminated) {
        return callback && callback({ success: false, error: 'Jugador no disponible' });
      }

      player.sabotageTriggered = true;
      player.hasGuessedThisRound = true;
      (player as any).currentGuessIndex = undefined;

      io.to(room.code).emit('player_locked_in', { nickname: player.nickname, socketId: socket.id });
      io.to(room.code).emit('room_updated', room);
      return callback && callback({ success: true, message: '🚨 ¡Sabotaje enviado! Se evaluará al final de la ronda.' });
    });

    // PLAYER: Steal a card from a rival in Robo de Épocas mode
    socket.on('steal_card', (payload: { code: string; targetSocketId: string; cardIndex: number }, callback) => {
      const room = activeRooms.get(payload.code);
      if (!room || room.rumbleVariant !== 'steal') {
        return callback && callback({ success: false, error: 'El modo Robo de Épocas no está activo' });
      }

      const attacker = room.players[socket.id];
      const target = room.players[payload.targetSocketId];
      if (!attacker || !attacker.canSteal || attacker.isEliminated) {
        return callback && callback({ success: false, error: 'No tienes un token de robo disponible' });
      }
      if (!target || target.socketId === attacker.socketId || target.timeline.length === 0) {
        return callback && callback({ success: false, error: 'Rival no válido para robar' });
      }

      attacker.canSteal = false;

      // Rival Shield check!
      if (target.instruments && target.instruments.length > 0) {
        const shieldUsed = target.instruments[0];
        target.instruments = target.instruments.slice(1);

        io.to(room.code).emit('instrument_awarded', {
          playerName: target.nickname,
          avatar: target.avatar,
          type: 'shield',
          typeName: '🛡️ ¡Escudo Activado!',
          instrument: '🛡️',
          matchedAnswer: `¡Bloqueó el robo de ${attacker.nickname} usando su ${shieldUsed}!`,
        });
        io.to(room.code).emit('room_updated', room);
        return callback && callback({ success: true, blocked: true, message: `🛡️ ${target.nickname} bloqueó tu robo con un Escudo de Instrumento.` });
      }

      // Steal card!
      const [stolenCard] = target.timeline.splice(payload.cardIndex, 1);
      if (!stolenCard) {
        return callback && callback({ success: false, error: 'Carta no encontrada' });
      }

      let insertIdx = 0;
      while (insertIdx < attacker.timeline.length && attacker.timeline[insertIdx].year <= stolenCard.year) {
        insertIdx++;
      }
      attacker.timeline.splice(insertIdx, 0, stolenCard);
      attacker.score += 100;

      io.to(room.code).emit('instrument_awarded', {
        playerName: attacker.nickname,
        avatar: attacker.avatar,
        type: 'steal',
        typeName: '⚔️ ¡Robo Exitoso!',
        instrument: '⚔️',
        matchedAnswer: `¡Le robó "${stolenCard.title}" a ${target.nickname}!`,
      });

      if (attacker.timeline.length >= room.targetCards) {
        room.status = 'finished';
        room.winner = attacker;
        recordMatchStats(room);
      }

      io.to(room.code).emit('room_updated', room);
      return callback && callback({ success: true, blocked: false, message: `⚔️ ¡Robaste "${stolenCard.title}" con éxito!` });
    });

    // PLAYER: Illuminate Hidden Years in Quantum Jump mode (costs 1 instrument)
    socket.on('use_illuminate', (payload: { code: string }, callback) => {
      const room = activeRooms.get(payload.code);
      if (!room || room.rumbleVariant !== 'quantum_jump') {
        return callback && callback({ success: false, error: 'Solo disponible en El Salto Cuántico' });
      }
      const player = room.players[socket.id];
      if (!player || !player.instruments || player.instruments.length < 1) {
        return callback && callback({ success: false, error: 'Necesitas al menos 1 instrumento para iluminar los años' });
      }

      player.instruments = player.instruments.slice(1);
      io.to(room.code).emit('room_updated', room);
      return callback && callback({ success: true, message: '✨ ¡Años iluminados durante 6 segundos!' });
    });

    // PLAYER: Trade 3 instruments for +1 Life in Survival / Bomb mode
    socket.on('use_extra_life', (payload: { code: string }, callback) => {
      const room = activeRooms.get(payload.code);
      if (!room || (room.rumbleVariant !== 'survival' && room.rumbleVariant !== 'bomb')) {
        return callback && callback({ success: false, error: 'Solo disponible en modos con vidas (Supervivencia / Bomba)' });
      }
      const player = room.players[socket.id];
      if (!player || player.isEliminated) {
        return callback && callback({ success: false, error: 'Jugador no disponible' });
      }
      if (!player.instruments || player.instruments.length < 3) {
        return callback && callback({ success: false, error: 'Necesitas al menos 3 instrumentos para recuperar 1 vida' });
      }
      if (player.lives >= 5) {
        return callback && callback({ success: false, error: 'Ya alcanzaste el máximo de 5 vidas' });
      }

      player.instruments = player.instruments.slice(3);
      player.lives += 1;

      io.to(room.code).emit('instrument_awarded', {
        id: `${Date.now()}_heal_${socket.id}`,
        playerName: player.nickname,
        avatar: player.avatar,
        type: 'heal',
        typeName: '❤️ ¡+1 Vida Recuperada!',
        instrument: '❤️',
        matchedAnswer: `¡${player.nickname} canjeó 3 instrumentos y ahora tiene ${player.lives} ❤️!`,
      });
      io.to(room.code).emit('room_updated', room);
      return callback && callback({ success: true, lives: player.lives, message: `❤️ ¡Recuperaste 1 vida! Ahora tienes ${player.lives} vidas.` });
    });

    // HOST: Restart Room (Rematch with ALL connected players & optional new mode/genre!)
    socket.on('restart_room', async (payload: {
      code: string;
      rumbleVariant?: RumbleVariant;
      audioMode?: RoomAudioMode;
      selectedGenreId?: number | null;
      selectedGenreIds?: number[] | null;
      minYear?: number | null;
      maxYear?: number | null;
      targetCards?: number;
      initialLives?: number;
      immediateStart?: boolean;
    }, callback) => {
      try {
        const room = activeRooms.get(payload.code);
        if (!room) return callback && callback({ success: false, error: 'Sala no existe' });
        if (room.hostSocketId !== socket.id) return callback && callback({ success: false, error: 'Solo el anfitrión puede reiniciar la sala' });

        if (roomTimers.has(room.code)) {
          clearInterval(roomTimers.get(room.code)!);
          roomTimers.delete(room.code);
        }

        if (payload.rumbleVariant) room.rumbleVariant = payload.rumbleVariant;
        if (payload.audioMode) room.audioMode = payload.audioMode;
        if (payload.selectedGenreId !== undefined) room.selectedGenreId = payload.selectedGenreId;
        if (payload.selectedGenreIds !== undefined) {
          const cleanIds = Array.isArray(payload.selectedGenreIds)
            ? Array.from(new Set(payload.selectedGenreIds.map(Number).filter((g) => Number.isInteger(g) && g > 1)))
            : [];
          room.selectedGenreIds = cleanIds.length > 0 ? cleanIds : null;
          if (cleanIds.length === 1) room.selectedGenreId = cleanIds[0];
          else if (cleanIds.length > 1) room.selectedGenreId = null;
        }
        if (payload.minYear !== undefined) room.minYear = payload.minYear || null;
        if (payload.maxYear !== undefined) room.maxYear = payload.maxYear || null;
        if (payload.targetCards) room.targetCards = payload.targetCards;
        if (payload.initialLives) room.initialLives = payload.initialLives;

        room.currentRound = 0;
        room.currentSong = null;
        room.cursedDecade = null;
        room.winner = null;
        room.roundTimeLeft = room.rumbleVariant === 'bomb' ? 10 : 25;

        // Reset every connected player while keeping them in the room!
        for (const p of Object.values(room.players)) {
          p.lives = room.initialLives;
          p.score = 0;
          p.isEliminated = false;
          p.timeline = [];
          p.instruments = [];
          p.hasGuessedThisRound = false;
          p.canSteal = false;
          p.sabotageTriggered = false;
          p.teamName = undefined;
          p.coopRole = undefined;
          delete p.lastGuessCorrect;
          (p as any).wonInstrumentThisRound = false;
          (p as any).guessedTitleThisRound = false;
          (p as any).guessedArtistThisRound = false;
          (p as any).currentGuessIndex = undefined;
        }

        if (payload.immediateStart) {
          // Deal 1 fresh starter card from the chosen category (without repeating already-played songs!)
          const playerIds = Object.keys(room.players);
          const starterSongs = await fetchStarterSongsForRoom(room, playerIds.length);
          const playedKeys = getPlayedKeysSet(room.code);

          let idx = 0;
          for (const pid of playerIds) {
            const starter = starterSongs[idx % starterSongs.length];
            idx++;
            room.players[pid].timeline = [{
              song_id: starter.id,
              title: starter.title,
              artist: starter.artist,
              year: starter.release_year,
              cover_url: starter.cover_url,
            }];
            room.playedSongIds.push(starter.id);
            playedKeys.add(getSongKey(starter));
          }

          if (room.rumbleVariant === 'coop_partners') {
            const competingPlayers = Object.values(room.players).filter(
              (p) => !(p.isHost && p.nickname === 'EraSpin TV')
            );
            const teamColors = ['🟢', '🔵', '🟣', '🟠', '🟡', '🔴', '🩵', '🩷'];
            competingPlayers.forEach((p, i) => {
              const teamNum = Math.floor(i / 2) + 1;
              const color = teamColors[(teamNum - 1) % teamColors.length];
              p.teamName = `${color} Equipo ${teamNum}`;
              p.coopRole = i % 2 === 0 ? 'giver' : 'guesser';
            });
          }

          room.status = 'playing';
          pool
            .query('UPDATE rooms SET status = "playing", rumble_variant = ?, selected_genre_id = ? WHERE code = ?', [
              room.rumbleVariant,
              room.selectedGenreId,
              room.code,
            ])
            .catch(() => {});

          io.to(room.code).emit('room_restarted', room);
          io.to(room.code).emit('game_started', room);
        } else {
          room.status = 'waiting';
          pool
            .query('UPDATE rooms SET status = "waiting", rumble_variant = ?, selected_genre_id = ? WHERE code = ?', [
              room.rumbleVariant,
              room.selectedGenreId,
              room.code,
            ])
            .catch(() => {});

          io.to(room.code).emit('room_restarted', room);
          io.to(room.code).emit('room_updated', room);
        }

        if (typeof callback === 'function') {
          callback({ success: true, room });
        }
      } catch (err: any) {
        console.error('[restart_room error]:', err);
        if (typeof callback === 'function') callback({ success: false, error: err.message });
      }
    });

    // Disconnect
    const ALLOWED_REACTIONS = new Set(['🔥', '😂', '😱', '👏', '💀']);
    let lastReactionAt = 0;

    // LIVE REACTIONS: Floating emoji reactions in Live Party & Smart TV rooms
    socket.on('send_reaction', (payload: { code?: string; emoji?: string }) => {
      const now = Date.now();
      if (now - lastReactionAt < 750) return;
      const code = (payload?.code || '').trim().toUpperCase();
      const emoji = typeof payload?.emoji === 'string' ? payload.emoji.trim() : '';
      if (!code || !ALLOWED_REACTIONS.has(emoji)) return;

      const room = activeRooms.get(code);
      if (!room) return;
      const sender = room.players[socket.id];
      if (!sender) return;

      lastReactionAt = now;
      io.to(code).emit('reaction_received', {
        id: `${now}_${socket.id}_${Math.random().toString(36).slice(2, 6)}`,
        emoji,
        senderName: sender.nickname,
        senderAvatar: sender.avatar,
      });
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Disconnected: ${socket.id}`);
      const presenceRes = presenceStore.unregisterSocket(socket.id);
      if (presenceRes && presenceRes.wentOffline) {
        touchUserLastConnection(presenceRes.userId, true);
        notifyFriendsPresence(presenceRes.userId, 'offline');
      }

      for (const [code, room] of activeRooms.entries()) {
        if (room.players[socket.id]) {
          const leaving = room.players[socket.id];
          console.log(`Player ${leaving.nickname} left room ${code}`);
          delete room.players[socket.id];

          if (room.hostSocketId === socket.id) {
            // Assign next available player as host or close room
            const remaining = Object.values(room.players);
            if (remaining.length > 0) {
              remaining[0].isHost = true;
              room.hostSocketId = remaining[0].socketId;
            } else {
              if (roomTimers.has(code)) {
                clearInterval(roomTimers.get(code)!);
                roomTimers.delete(code);
              }
              activeRooms.delete(code);
              roomPlayedKeys.delete(code);
              continue;
            }
          }

          io.to(code).emit('room_updated', room);
        }
      }
    });
  });
}

// Transition to Trivia Extra Time phase (+25s) before final reveal
function startTriviaExtraPhase(io: Server, room: RoomState) {
  room.status = 'round_trivia_extra' as any;
  room.roundTimeLeft = 25; // 25s extra time for typing title & artist

  io.to(room.code).emit('trivia_extra_started', { duration: 25 });
  io.to(room.code).emit('room_updated', room);

  if (roomTimers.has(room.code)) {
    clearInterval(roomTimers.get(room.code)!);
  }

  const extraTimer = setInterval(() => {
    room.roundTimeLeft -= 1;
    io.to(room.code).emit('timer_tick', { timeLeft: room.roundTimeLeft });

    if (room.roundTimeLeft <= 0) {
      clearInterval(extraTimer);
      roomTimers.delete(room.code);
      evaluateRound(io, room);
    }
  }, 1000);

  roomTimers.set(room.code, extraTimer);
}

// Evaluate round results and broadcast revealed song & scores
function evaluateRound(io: Server, room: RoomState) {
  if (!room.currentSong) return;

  room.status = 'round_result';
  const song = room.currentSong;

  const isActuallyCursed =
    room.rumbleVariant === 'cursed_decade' &&
    !!room.cursedDecade &&
    song.release_year >= room.cursedDecade.start &&
    song.release_year <= room.cursedDecade.end;

  const playerResults: Array<{
    socketId: string;
    nickname: string;
    correct: boolean;
    lives: number;
    timelineCount: number;
    isEliminated: boolean;
    reason?: 'sabotage_success' | 'sabotage_false_alarm' | 'cursed_trap' | 'bomb_exploded';
  }> = [];

  for (const player of Object.values(room.players)) {
    if (player.isEliminated) continue;
    if (player.isHost && player.nickname === 'EraSpin TV') continue;

    const guessIndex = (player as any).currentGuessIndex;
    let isCorrect = false;
    let reason: 'sabotage_success' | 'sabotage_false_alarm' | 'cursed_trap' | 'bomb_exploded' | undefined;
    let shouldAddCard = false;

    if (room.rumbleVariant === 'cursed_decade') {
      if (player.sabotageTriggered) {
        if (isActuallyCursed) {
          isCorrect = true;
          reason = 'sabotage_success';
          player.score += 200;
          if (!player.instruments) player.instruments = [];
          player.instruments.push('🎷');
        } else {
          isCorrect = false;
          reason = 'sabotage_false_alarm';
        }
      } else if (isActuallyCursed) {
        isCorrect = false;
        reason = 'cursed_trap';
      } else if (player.hasGuessedThisRound && typeof guessIndex === 'number') {
        isCorrect = isValidTimelinePlacement(player.timeline, guessIndex, song.release_year);
        shouldAddCard = isCorrect;
      }
    } else {
      if (player.hasGuessedThisRound && typeof guessIndex === 'number') {
        isCorrect = isValidTimelinePlacement(player.timeline, guessIndex, song.release_year);
        shouldAddCard = isCorrect;
      }
    }

    player.lastGuessCorrect = isCorrect;

    if (shouldAddCard && typeof guessIndex === 'number') {
      player.score += 100;
      const newCard: TimelineCard = {
        song_id: song.id,
        title: song.title,
        artist: song.artist,
        year: song.release_year,
        cover_url: song.cover_url
      };
      player.timeline = insertCardIntoTimeline(player.timeline, guessIndex, newCard);

      // In Steal mode, correct timeline placement unlocks Steal token!
      if (room.rumbleVariant === 'steal') {
        player.canSteal = true;
      }

      // In Co-op Partners mode, reward teammate bonus points too
      if (room.rumbleVariant === 'coop_partners' && player.teamName) {
        const teammate = Object.values(room.players).find(
          (other) => other.socketId !== player.socketId && other.teamName === player.teamName
        );
        if (teammate) {
          teammate.score += 50;
        }
      }
    } else if (!isCorrect) {
      if (room.rumbleVariant === 'survival' || room.rumbleVariant === 'bomb') {
        player.lives = Math.max(0, player.lives - 1);
        if (room.rumbleVariant === 'bomb') {
          reason = 'bomb_exploded';
        }
        if (player.lives === 0) {
          player.isEliminated = true;
        }
      }
    }

    playerResults.push({
      socketId: player.socketId || '',
      nickname: player.nickname,
      correct: isCorrect,
      lives: player.lives,
      timelineCount: player.timeline.length,
      isEliminated: player.isEliminated,
      reason,
    });
  }

  // Check Game Over Conditions
  const competingPlayers = Object.values(room.players).filter(
    (p) => !(p.isHost && p.nickname === 'EraSpin TV')
  );
  const activePlayers = competingPlayers.filter((p) => !p.isEliminated);

  let winner: Player | null = null;
  if (room.rumbleVariant === 'survival' || room.rumbleVariant === 'bomb') {
    if (activePlayers.length === 1 && competingPlayers.length > 1) {
      winner = activePlayers[0];
      room.status = 'finished';
      room.winner = winner;
    } else if (activePlayers.length === 0 && competingPlayers.length > 0) {
      room.status = 'finished';
    } else if (room.rumbleVariant === 'bomb') {
      const reachedTarget = competingPlayers.find((p) => p.timeline.length >= room.targetCards);
      if (reachedTarget) {
        winner = reachedTarget;
        room.status = 'finished';
        room.winner = winner;
      }
    }
  } else {
    // race, steal, cursed_decade, coop_partners, quantum_jump
    const reachedTarget = competingPlayers.find((p) => p.timeline.length >= room.targetCards);
    if (reachedTarget) {
      winner = reachedTarget;
      room.status = 'finished';
      room.winner = winner;
    }
  }

  if (room.status === 'finished') {
    recordMatchStats(room);
  }

  // Broadcast revealed song and results
  io.to(room.code).emit('round_evaluated', {
    revealedSong: {
      id: song.id,
      title: song.title,
      artist: song.artist,
      year: song.release_year,
      cover_url: song.cover_url
    },
    cursedDecade: room.cursedDecade,
    isActuallyCursed,
    results: playerResults,
    roomState: room,
    isGameOver: room.status === 'finished',
    winner
  });
}
