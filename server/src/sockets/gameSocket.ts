import { Server, Socket } from 'socket.io';
import { pool } from '../config/db.js';
import { RoomState, Player, TimelineCard, Song, RumbleVariant, CursedDecadeInfo } from '../types/index.js';
import { generateRoomCode, isValidTimelinePlacement, insertCardIntoTimeline, isFuzzyMatch } from '../services/gameEngine.js';
import { fetchTrackFromiTunes, isAudioUrlAlive } from '../services/itunes.js';

// In-memory active rooms for low-latency multiplayer sync
const activeRooms = new Map<string, RoomState>();
const roomTimers = new Map<string, NodeJS.Timeout>();

const CURSED_DECADES: CursedDecadeInfo[] = [
  { name: 'Años 60s & 70s', start: 1960, end: 1979, badge: '60s-70s 🎸' },
  { name: 'Años 80s', start: 1980, end: 1989, badge: '80s 🕹️' },
  { name: 'Años 90s', start: 1990, end: 1999, badge: '90s 📼' },
  { name: 'Años 2000s', start: 2000, end: 2009, badge: '2000s 💿' },
  { name: 'Años 2010s', start: 2010, end: 2019, badge: '2010s 📱' },
  { name: 'Años 2020s+', start: 2020, end: 2030, badge: '2020s+ ⚡' },
];

export function setupGameSockets(io: Server) {
  // Ensure MySQL rooms.rumble_variant supports all party modes seamlessly
  pool
    .query("ALTER TABLE rooms MODIFY COLUMN rumble_variant VARCHAR(40) DEFAULT 'survival'")
    .catch((err) => console.warn('[DB Migration] rumble_variant alter skipped/handled:', err.message));

  io.on('connection', (socket: Socket) => {
    console.log(`[Socket] Connected: ${socket.id}`);

    // HOST: Create a new room
    socket.on('create_room', async (payload: {
      gameMode?: 'royal_rumble';
      rumbleVariant?: RumbleVariant;
      initialLives?: number;
      targetCards?: number;
      selectedGenreId?: number | null;
      hostNickname?: string;
      avatar?: string;
    }, callback) => {
      try {
        const code = generateRoomCode();
        const rumbleVariant: RumbleVariant = payload.rumbleVariant || 'survival';
        const initialLives = payload.initialLives || 3;
        const targetCards = payload.targetCards || 10;
        const selectedGenreId = payload.selectedGenreId || null;
        const hostNickname = payload.hostNickname || 'Host';
        const hostAvatar = payload.avatar || '👑';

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

        const hostPlayer: Player = {
          id: `host_${socket.id}`,
          socketId: socket.id,
          nickname: hostNickname,
          avatar: hostAvatar,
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
          maxPlayers: 16,
          initialLives,
          targetCards,
          selectedGenreId,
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
    }, callback) => {
      try {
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

        if (roomState.status === 'playing' || roomState.status === 'round_active') {
          // If already playing, allow reconnecting if nickname matches
          const existingPlayer = Object.values(roomState.players).find(p => p.nickname.toLowerCase() === payload.nickname.toLowerCase());
          if (existingPlayer) {
            delete roomState.players[existingPlayer.socketId || ''];
            existingPlayer.socketId = socket.id;
            roomState.players[socket.id] = existingPlayer;
            socket.join(code);
            io.to(code).emit('room_updated', roomState);
            return callback && callback({ success: true, room: roomState, player: existingPlayer });
          }
          return callback && callback({ success: false, error: 'La partida ya comenzó' });
        }

        // Enforce 16-player limit for joined players
        const joinedPlayersCount = Object.values(roomState.players).filter(p => !p.isHost).length;
        if (joinedPlayersCount >= (roomState.maxPlayers || 16)) {
          return callback && callback({ success: false, error: 'La sala alcanzó el límite máximo de 16 jugadores' });
        }

        // Add player
        const player: Player = {
          id: socket.id,
          socketId: socket.id,
          nickname: payload.nickname.trim(),
          avatar: payload.avatar || '🎵',
          isHost: false,
          lives: roomState.initialLives,
          score: 0,
          isEliminated: false,
          timeline: [],
          instruments: [],
        };

        roomState.players[socket.id] = player;
        socket.join(code);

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

    // HOST: Start game
    socket.on('start_game', async (payload: { code: string }, callback) => {
      try {
        const room = activeRooms.get(payload.code);
        if (!room) return callback && callback({ success: false, error: 'Sala no existe' });
        if (room.hostSocketId !== socket.id) return callback && callback({ success: false, error: 'No eres el anfitrión' });

        // Deal 1 initial revealed card to each player to start their timeline
        const [starterSongs]: any = await pool.query(
          `SELECT id, title, artist, release_year, cover_url FROM songs WHERE is_active = TRUE AND preview_url IS NOT NULL AND preview_url != '' ORDER BY RAND() LIMIT ?`,
          [Object.keys(room.players).length + 5]
        );

        let i = 0;
        for (const pid of Object.keys(room.players)) {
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

        // Select a song not played yet
        let query = "SELECT * FROM songs WHERE is_active = TRUE AND preview_url IS NOT NULL AND preview_url != ''";
        const params: any[] = [];
        if (room.playedSongIds.length > 0) {
          query += ` AND id NOT IN (${room.playedSongIds.map(() => '?').join(',')})`;
          params.push(...room.playedSongIds);
        }
        if (room.selectedGenreId && room.selectedGenreId !== 1) {
          query += ` AND id IN (SELECT song_id FROM song_genres WHERE genre_id = ?)`;
          params.push(room.selectedGenreId);
        }
        query += ' ORDER BY RAND() LIMIT 1';

        let [songs]: any = await pool.query(query, params);
        if (songs.length === 0) {
          // Reset played songs if we ran out
          room.playedSongIds = [];
          [songs] = await pool.query("SELECT * FROM songs WHERE is_active = TRUE AND preview_url IS NOT NULL AND preview_url != '' ORDER BY RAND() LIMIT 1");
        }

        const song = songs[0];
        room.playedSongIds.push(song.id);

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
          (p as any).guessedTitleThisRound = false;
          (p as any).guessedArtistThisRound = false;
          delete p.lastGuessCorrect;
          (p as any).currentGuessIndex = undefined;

          // Alternate roles between giver/guesser each round in Co-op Partners
          if (room.rumbleVariant === 'coop_partners' && room.currentRound > 1 && p.coopRole) {
            p.coopRole = p.coopRole === 'giver' ? 'guesser' : 'giver';
          }
        }

        // Send audio ONLY to Host socket with fallback song info
        socket.emit('play_audio_host', {
          previewUrl: song.preview_url,
          duration: isBombMode ? 10 : 30,
          title: song.title,
          artist: song.artist,
        });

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

    // PLAYER: Guess Trivia (Title or Artist with 95% individual tolerance) to gain instruments
    socket.on('guess_trivia', (payload: { code: string; type?: 'title' | 'artist'; guess?: string; title?: string; artist?: string }, callback) => {
      const room = activeRooms.get(payload.code);
      if (!room || !room.currentSong || (room.status !== 'round_active' && room.status !== ('round_trivia_extra' as any))) {
        return callback && callback({ success: false, error: 'Ronda no activa' });
      }
      const player = room.players[socket.id] as any;
      if (!player || player.isEliminated) {
        return callback && callback({ success: false, error: 'Jugador no disponible' });
      }

      const INSTRUMENTS = ['🎸', '🥁', '🎷', '🎹', '🎺', '🪕', '🎤'];

      // Target to evaluate: 'title' or 'artist'
      const targetType: 'title' | 'artist' = payload.type || (payload.title ? 'title' : 'artist');
      const guessText = (payload.guess || (targetType === 'title' ? payload.title : payload.artist) || '').trim();

      if (!guessText) {
        return callback && callback({ success: false, error: 'Por favor escribe tu respuesta' });
      }

      if (targetType === 'title') {
        if (player.guessedTitleThisRound) {
          return callback && callback({ success: false, error: 'Ya adivinaste el título de esta canción' });
        }
        const res = isFuzzyMatch(guessText, room.currentSong.title, 0.95);
        if (res.isMatch) {
          player.guessedTitleThisRound = true;
          if (!player.instruments) player.instruments = [];
          const gained = INSTRUMENTS[Math.floor(Math.random() * INSTRUMENTS.length)];
          player.instruments.push(gained);
          if (room.rumbleVariant === 'steal') {
            player.canSteal = true;
          }

          // Broadcast announcement to entire room!
          io.to(room.code).emit('instrument_awarded', {
            playerName: player.nickname,
            avatar: player.avatar,
            type: 'title',
            typeName: 'la Canción',
            instrument: gained,
            matchedAnswer: room.currentSong.title,
          });

          io.to(room.code).emit('room_updated', room);
          return callback && callback({
            success: true,
            matched: true,
            type: 'title',
            instrument: gained,
            similarity: res.similarity,
            message: `¡Increíble! Adivinaste la canción con ${res.similarity}% de similitud. ¡Ganaste un ${gained}!`
          });
        } else {
          return callback && callback({
            success: true,
            matched: false,
            type: 'title',
            similarity: res.similarity,
            message: `Casi (${res.similarity}%). Se requiere al menos 95% individual.`
          });
        }
      } else {
        if (player.guessedArtistThisRound) {
          return callback && callback({ success: false, error: 'Ya adivinaste el artista de esta canción' });
        }
        const res = isFuzzyMatch(guessText, room.currentSong.artist, 0.95);
        if (res.isMatch) {
          player.guessedArtistThisRound = true;
          if (!player.instruments) player.instruments = [];
          const gained = INSTRUMENTS[Math.floor(Math.random() * INSTRUMENTS.length)];
          player.instruments.push(gained);
          if (room.rumbleVariant === 'steal') {
            player.canSteal = true;
          }

          // Broadcast announcement to entire room!
          io.to(room.code).emit('instrument_awarded', {
            playerName: player.nickname,
            avatar: player.avatar,
            type: 'artist',
            typeName: 'el Artista',
            instrument: gained,
            matchedAnswer: room.currentSong.artist,
          });

          io.to(room.code).emit('room_updated', room);
          return callback && callback({
            success: true,
            matched: true,
            type: 'artist',
            instrument: gained,
            similarity: res.similarity,
            message: `¡Exacto! Adivinaste el artista con ${res.similarity}% de similitud. ¡Ganaste un ${gained}!`
          });
        } else {
          return callback && callback({
            success: true,
            matched: false,
            type: 'artist',
            similarity: res.similarity,
            message: `Casi (${res.similarity}%). Se requiere al menos 95% individual.`
          });
        }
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

    // Disconnect
    socket.on('disconnect', () => {
      console.log(`[Socket] Disconnected: ${socket.id}`);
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
              return;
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
