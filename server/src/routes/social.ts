import { Router, Response } from 'express';
import { pool } from '../config/db.js';
import { AuthenticatedRequest, mapUserRow, requireAuth, sanitizeString } from '../services/authService.js';
import { presenceStore } from '../services/presenceStore.js';
import { sendPushToUser } from '../services/pushService.js';

export const socialRouter = Router();

// All social endpoints require active authentication
socialRouter.use(requireAuth);

// GET /api/social/friends — Accepted friends (with live presence) + incoming & outgoing requests
socialRouter.get('/friends', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const myId = req.user!.id;

    const [rows]: any = await pool.query(
      `SELECT f.id AS friendship_id, f.requester_id, f.addressee_id, f.status, f.created_at,
              u.id, u.username, u.tag_code, u.display_name, u.avatar, u.xp, u.level,
              u.games_played, u.games_won, u.current_streak, u.best_streak, u.last_connection,
              u.equipped_title, u.equipped_frame, u.equipped_name_style, u.avatar_effect, u.is_alpha_founder
       FROM friendships f
       INNER JOIN users u ON u.id = IF(f.requester_id = ?, f.addressee_id, f.requester_id)
       WHERE (f.requester_id = ? OR f.addressee_id = ?) AND f.status != 'blocked'
       ORDER BY f.updated_at DESC`,
      [myId, myId, myId]
    );

    const friends: any[] = [];
    const incoming: any[] = [];
    const outgoing: any[] = [];

    for (const row of rows) {
      const profile = mapUserRow(row, false);
      const presence = presenceStore.getPresence(profile.id);
      const item = {
        friendshipId: row.friendship_id,
        ...profile,
        presence: presence.status,
        roomCode: presence.roomCode || null,
      };

      if (row.status === 'accepted') {
        friends.push(item);
      } else if (row.status === 'pending') {
        if (row.addressee_id === myId) {
          incoming.push(item);
        } else {
          outgoing.push(item);
        }
      }
    }

    // Sort friends: online/in_game first, then alphabetically
    friends.sort((a, b) => {
      const rank = (s: string) => (s === 'online' ? 0 : s === 'in_game' ? 1 : 2);
      return rank(a.presence) - rank(b.presence) || a.displayName.localeCompare(b.displayName);
    });

    return res.json({
      success: true,
      friends,
      incoming,
      outgoing,
    });
  } catch (err: any) {
    console.error('[social/friends error]:', err.message);
    return res.status(500).json({ success: false, error: 'Error cargando lista de amigos' });
  }
});

// GET /api/social/search?q=... — Find players by username, display_name or username#tag
socialRouter.get('/search', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const myId = req.user!.id;
    const raw = sanitizeString(req.query.q, 40);
    if (raw.length < 2) {
      return res.json({ success: true, results: [] });
    }

    let rows: any[] = [];
    if (raw.includes('#')) {
      const [uPart, tPart] = raw.split('#');
      const [r]: any = await pool.query(
        `SELECT id, username, tag_code, display_name, avatar, xp, level, games_played, games_won, current_streak, best_streak, accept_friend_requests, is_test_account,
                equipped_title, equipped_frame, equipped_name_style, avatar_effect, is_alpha_founder
         FROM users
         WHERE id != ? AND LOWER(username) LIKE LOWER(?) AND tag_code LIKE ?
         LIMIT 30`,
        [myId, `%${uPart.trim()}%`, `${(tPart || '').trim()}%`]
      );
      rows = r;
    } else {
      const [r]: any = await pool.query(
        `SELECT id, username, tag_code, display_name, avatar, xp, level, games_played, games_won, current_streak, best_streak, accept_friend_requests, is_test_account,
                equipped_title, equipped_frame, equipped_name_style, avatar_effect, is_alpha_founder
         FROM users
         WHERE id != ? AND (LOWER(username) LIKE LOWER(?) OR LOWER(display_name) LIKE LOWER(?) OR tag_code = ?)
         LIMIT 30`,
        [myId, `%${raw}%`, `%${raw}%`, raw]
      );
      rows = r;
    }

    if (rows.length === 0) {
      return res.json({ success: true, results: [] });
    }

    const ids = rows.map((r) => r.id);
    const [rels]: any = await pool.query(
      `SELECT requester_id, addressee_id, status FROM friendships
       WHERE (requester_id = ? AND addressee_id IN (?)) OR (addressee_id = ? AND requester_id IN (?))`,
      [myId, ids, myId, ids]
    );

    const relMap = new Map<number, string>();
    const blockedIds = new Set<number>();
    for (const rel of rels) {
      const otherId = rel.requester_id === myId ? rel.addressee_id : rel.requester_id;
      if (rel.status === 'blocked') {
        blockedIds.add(otherId);
      } else if (rel.status === 'accepted') {
        relMap.set(otherId, 'friend');
      } else if (rel.requester_id === myId) {
        relMap.set(otherId, 'outgoing_pending');
      } else {
        relMap.set(otherId, 'incoming_pending');
      }
    }

    const results = rows
      .filter((row) => {
        if (blockedIds.has(row.id)) return false;
        const relationship = relMap.get(row.id) || 'none';
        // Hide users who disabled friend requests (disabled by default on test accounts) from stranger search
        if (row.accept_friend_requests === 0 && relationship === 'none') {
          return false;
        }
        return true;
      })
      .slice(0, 15)
      .map((row) => {
        const p = mapUserRow(row, false);
        return {
          ...p,
          presence: presenceStore.getPresence(p.id).status,
          relationship: relMap.get(p.id) || 'none',
        };
      });

    return res.json({ success: true, results });
  } catch (err: any) {
    console.error('[social/search error]:', err.message);
    return res.status(500).json({ success: false, error: 'Error buscando jugadores' });
  }
});

// POST /api/social/friends/request — Send friend request by targetUserId or friendTag
socialRouter.post('/friends/request', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const myId = req.user!.id;
    let targetUserId = Number(req.body?.targetUserId) || 0;
    const friendTag = sanitizeString(req.body?.friendTag, 40);

    if (!targetUserId && friendTag) {
      if (friendTag.includes('#')) {
        const [u, t] = friendTag.split('#');
        const [rows]: any = await pool.query(
          'SELECT id FROM users WHERE LOWER(username) = LOWER(?) AND tag_code = ? LIMIT 1',
          [u.trim(), t.trim()]
        );
        if (rows.length > 0) targetUserId = rows[0].id;
      } else {
        const [rows]: any = await pool.query(
          'SELECT id FROM users WHERE LOWER(username) = LOWER(?) LIMIT 1',
          [friendTag]
        );
        if (rows.length > 0) targetUserId = rows[0].id;
      }
    }

    if (!targetUserId || targetUserId === myId) {
      return res.status(400).json({ success: false, error: 'Jugador no encontrado o inválido.' });
    }

    // Verify target user exists and accepts incoming friend requests
    const [targetRows]: any = await pool.query(
      'SELECT id, accept_friend_requests, is_test_account FROM users WHERE id = ? LIMIT 1',
      [targetUserId]
    );
    if (!targetRows || targetRows.length === 0) {
      return res.status(404).json({ success: false, error: 'Jugador no encontrado.' });
    }
    const targetAcceptsRequests = targetRows[0].accept_friend_requests !== 0;

    // Check existing relationship in either direction
    const [existing]: any = await pool.query(
      `SELECT id, requester_id, addressee_id, status FROM friendships
       WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)
       LIMIT 1`,
      [myId, targetUserId, targetUserId, myId]
    );

    if (existing.length > 0) {
      const rel = existing[0];
      if (rel.status === 'blocked') {
        return res.status(403).json({ success: false, error: 'No puedes enviar solicitud a este usuario.' });
      }
      if (rel.status === 'accepted') {
        return res.status(409).json({ success: false, error: 'Ya son amigos.' });
      }
      if (rel.requester_id === targetUserId && rel.status === 'pending') {
        // Mutual request -> auto-accept!
        await pool.query("UPDATE friendships SET status = 'accepted' WHERE id = ?", [rel.id]);
        presenceStore.emitToUser(targetUserId, 'friend_request_accepted', {
          friend: req.user,
        });
        return res.json({ success: true, status: 'accepted', message: '¡Solicitud aceptada mutuamente!' });
      }
      return res.status(409).json({ success: false, error: 'Ya enviaste una solicitud pendiente.' });
    }

    if (!targetAcceptsRequests) {
      return res.status(403).json({
        success: false,
        error: 'Este jugador no acepta solicitudes de amistad en este momento.',
      });
    }

    const [ins]: any = await pool.query(
      "INSERT INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, 'pending')",
      [myId, targetUserId]
    );

    // Real-time alert to target user if online + offline push notification!
    presenceStore.emitToUser(targetUserId, 'friend_request_received', {
      friendshipId: ins.insertId,
      from: req.user,
    });
    void sendPushToUser(targetUserId, {
      title: '👋 Nueva solicitud de amistad',
      body: `${req.user!.displayName} quiere agregarte en EraSpin.`,
      channelId: 'eraspin_invites',
      data: { type: 'friend_request' },
    });

    return res.status(201).json({ success: true, status: 'pending', message: 'Solicitud de amistad enviada.' });
  } catch (err: any) {
    console.error('[social/friends/request error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo enviar la solicitud.' });
  }
});

// POST /api/social/friends/respond — Accept or decline an incoming friend request
socialRouter.post('/friends/respond', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const myId = req.user!.id;
    const friendshipId = Number(req.body?.friendshipId);
    const action = req.body?.action === 'accept' ? 'accept' : 'decline';

    if (!friendshipId) {
      return res.status(400).json({ success: false, error: 'Solicitud inválida.' });
    }

    const [rows]: any = await pool.query(
      "SELECT * FROM friendships WHERE id = ? AND addressee_id = ? AND status = 'pending' LIMIT 1",
      [friendshipId, myId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ success: false, error: 'Solicitud no encontrada.' });
    }

    const rel = rows[0];
    if (action === 'accept') {
      await pool.query("UPDATE friendships SET status = 'accepted' WHERE id = ?", [friendshipId]);
      presenceStore.emitToUser(rel.requester_id, 'friend_request_accepted', {
        friend: req.user,
      });
      return res.json({ success: true, status: 'accepted' });
    } else {
      await pool.query('DELETE FROM friendships WHERE id = ?', [friendshipId]);
      return res.json({ success: true, status: 'declined' });
    }
  } catch (err: any) {
    console.error('[social/friends/respond error]:', err.message);
    return res.status(500).json({ success: false, error: 'Error respondiendo solicitud.' });
  }
});

// DELETE /api/social/friends/:friendId — Remove friend or cancel outgoing request
socialRouter.delete('/friends/:friendId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const myId = req.user!.id;
    const friendId = Number(req.params.friendId);
    if (!friendId) {
      return res.status(400).json({ success: false, error: 'ID inválido.' });
    }

    await pool.query(
      'DELETE FROM friendships WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)',
      [myId, friendId, friendId, myId]
    );
    return res.json({ success: true });
  } catch (err: any) {
    console.error('[social/friends/delete error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo eliminar.' });
  }
});

// GET /api/social/invites — Pending match invites from the last 10 minutes
socialRouter.get('/invites', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const myId = req.user!.id;
    const [rows]: any = await pool.query(
      `SELECT mi.id AS inviteId, mi.room_code AS roomCode, mi.rumble_variant AS rumbleVariant, mi.created_at AS createdAt,
              u.id AS senderId, u.username, u.tag_code, u.display_name, u.avatar
       FROM match_invites mi
       INNER JOIN users u ON u.id = mi.sender_id
       WHERE mi.receiver_id = ? AND mi.status = 'pending' AND mi.created_at >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)
       ORDER BY mi.created_at DESC
       LIMIT 10`,
      [myId]
    );

    const invites = rows.map((r: any) => ({
      inviteId: r.inviteId,
      roomCode: r.roomCode,
      rumbleVariant: r.rumbleVariant,
      createdAt: r.createdAt,
      sender: {
        id: r.senderId,
        username: r.username,
        tagCode: r.tag_code,
        displayName: r.display_name,
        avatar: r.avatar,
      },
    }));

    return res.json({ success: true, invites });
  } catch (err: any) {
    console.error('[social/invites error]:', err.message);
    return res.status(500).json({ success: false, error: 'Error cargando invitaciones' });
  }
});

// GET /api/social/blocked — List users blocked by current user
socialRouter.get('/blocked', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const myId = req.user!.id;
    const [rows]: any = await pool.query(
      `SELECT u.id, u.username, u.tag_code, u.display_name, u.avatar, u.xp, u.level,
              u.games_played, u.games_won, u.current_streak, u.best_streak, u.last_connection
       FROM friendships f
       INNER JOIN users u ON u.id = f.addressee_id
       WHERE f.requester_id = ? AND f.status = 'blocked'
       ORDER BY f.updated_at DESC`,
      [myId]
    );
    const blocked = rows.map((r: any) => mapUserRow(r, false));
    return res.json({ success: true, blocked });
  } catch (err: any) {
    console.error('[social/blocked error]:', err.message);
    return res.status(500).json({ success: false, error: 'Error cargando usuarios bloqueados' });
  }
});

// POST /api/social/block — Block a user (Apple Guideline 1.2 UGC safety)
socialRouter.post('/block', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const myId = req.user!.id;
    const targetUserId = Number(req.body?.targetUserId);
    if (!targetUserId || targetUserId === myId) {
      return res.status(400).json({ success: false, error: 'Usuario inválido.' });
    }

    // Remove any existing friendship rows in either direction, then record block from myId -> targetUserId
    await pool.query(
      'DELETE FROM friendships WHERE (requester_id = ? AND addressee_id = ?) OR (requester_id = ? AND addressee_id = ?)',
      [myId, targetUserId, targetUserId, myId]
    );
    await pool.query(
      "INSERT INTO friendships (requester_id, addressee_id, status) VALUES (?, ?, 'blocked')",
      [myId, targetUserId]
    );
    // Expire pending match invites from the blocked user
    await pool.query(
      "UPDATE match_invites SET status = 'declined' WHERE sender_id = ? AND receiver_id = ? AND status = 'pending'",
      [targetUserId, myId]
    );

    return res.json({ success: true, message: 'Usuario bloqueado correctamente.' });
  } catch (err: any) {
    console.error('[social/block error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo bloquear al usuario.' });
  }
});

// GET /api/social/leaderboard/global — Top 20 global players + current user's global rank
socialRouter.get('/leaderboard/global', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const myId = req.user!.id;
    const [topRows]: any = await pool.query(
      `SELECT id, username, tag_code, display_name, avatar, xp, level,
              games_played, games_won, current_streak, best_streak, solo_best_score,
              equipped_title, equipped_frame, equipped_name_style, avatar_effect, is_alpha_founder
       FROM users
       WHERE is_test_account = 0 AND LOWER(email) NOT LIKE '%@example.com'
       ORDER BY xp DESC, games_won DESC, level DESC, id ASC
       LIMIT 20`
    );

    const leaders = (topRows || []).map((row: any, idx: number) => ({
      rank: idx + 1,
      ...mapUserRow(row, false),
      presence: presenceStore.getPresence(row.id).status,
      isMe: row.id === myId,
    }));

    let myRank: number | null = leaders.find((l: any) => l.isMe)?.rank ?? null;
    if (myRank === null && !req.user?.isTestAccount) {
      const [[rankRow]]: any = await pool.query(
        `SELECT COUNT(*) + 1 AS my_rank
         FROM users
         WHERE is_test_account = 0
           AND LOWER(email) NOT LIKE '%@example.com'
           AND (
             xp > (SELECT xp FROM users WHERE id = ?)
             OR (xp = (SELECT xp FROM users WHERE id = ?) AND games_won > (SELECT games_won FROM users WHERE id = ?))
           )`,
        [myId, myId, myId]
      );
      myRank = Number(rankRow?.my_rank || 0) || null;
    }

    return res.json({
      success: true,
      leaders,
      myRank,
    });
  } catch (err: any) {
    console.error('[social/leaderboard/global error]:', err.message);
    return res.status(500).json({ success: false, error: 'Error cargando ranking global.' });
  }
});

// DELETE /api/social/block/:targetUserId — Unblock a user
socialRouter.delete('/block/:targetUserId', async (req: AuthenticatedRequest, res: Response) => {
  try {
    const myId = req.user!.id;
    const targetUserId = Number(req.params.targetUserId);
    if (!targetUserId) {
      return res.status(400).json({ success: false, error: 'ID inválido.' });
    }
    await pool.query(
      "DELETE FROM friendships WHERE requester_id = ? AND addressee_id = ? AND status = 'blocked'",
      [myId, targetUserId]
    );
    return res.json({ success: true });
  } catch (err: any) {
    console.error('[social/unblock error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo desbloquear.' });
  }
});
