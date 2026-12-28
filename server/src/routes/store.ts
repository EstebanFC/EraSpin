import { Router, Request, Response } from 'express';
import { pool } from '../config/db.js';
import {
  AuthenticatedRequest,
  getUserEntitlements,
  requireAuth,
  sanitizeString,
  verifyActiveSession,
} from '../services/authService.js';

export const storeRouter = Router();

// Toggle to `true` via Railway env var when ready to switch from Alpha Free to paid Production billing
export const STORE_PAYMENTS_LIVE = process.env.STORE_PAYMENTS_LIVE === 'true';
export const DONATION_URL = process.env.DONATION_URL || 'https://ko-fi.com/eraspin';

export interface StoreCatalogItem {
  key: string;
  name: string;
  badge: string;
  icon: string;
  category: 'pass' | 'modes' | 'songs' | 'cosmetic';
  priceMxn: number;
  priceUsd: string;
  tagline: string;
  perks: string[];
  includesKeys?: string[];
  recommended?: boolean;
}

export const STORE_CATALOG: StoreCatalogItem[] = [
  {
    key: 'pass_all_access',
    name: 'EraSpin Pass Completo',
    badge: 'Más popular • Pago único',
    icon: '👑',
    category: 'pass',
    priceMxn: 59,
    priceUsd: '2.99',
    tagline: 'Todo desbloqueado de por vida. Si el Host lo tiene, ¡toda la sala juega gratis!',
    perks: [
      'Todos los modos Fiesta Pro + Retos +18',
      'Catálogo Cine y Series + futuros packs temáticos',
      'Mix multi-género y filtros por décadas',
      'Todos los marcos VIP de Lobby y Smart TV',
    ],
    includesKeys: [
      'pass_all_access',
      'pack_party_pro',
      'pack_soundtracks',
      'pack_time_machine',
      'pack_neon_frames',
    ],
    recommended: true,
  },
  {
    key: 'pack_party_pro',
    name: 'Pack Modos Fiesta Pro',
    badge: 'Modos especiales',
    icon: '🔥',
    category: 'modes',
    priceMxn: 29,
    priceUsd: '1.49',
    tagline: 'Lleva tus reuniones al siguiente nivel con los modos extremos.',
    perks: [
      'Bomba de Tiempo (10s) y Robo de Épocas',
      'La Década Prohibida y El Salto Cuántico',
      'Retos de Fiesta +18 al fallar ronda',
    ],
  },
  {
    key: 'pack_soundtracks',
    name: 'Pack Cine y Series',
    badge: 'Catálogo especial',
    icon: '🎬',
    category: 'songs',
    priceMxn: 19,
    priceUsd: '0.99',
    tagline: '42+ soundtracks icónicos de películas y series inolvidables.',
    perks: [
      'Soundtracks de cine y series verificados',
      'Disponible en Pass & Play, Live Party, Solitario y Duelo 1v1',
      'Incluye futuras expansiones de Cine y Series',
    ],
  },
  {
    key: 'pack_time_machine',
    name: 'Pack Máquina del Tiempo',
    badge: 'Filtros avanzados',
    icon: '🕰️',
    category: 'modes',
    priceMxn: 19,
    priceUsd: '0.99',
    tagline: 'Arma partidas exactamente de las eras y géneros que tu grupo domina.',
    perks: [
      'Mix personalizado combinando múltiples géneros',
      'Filtros por décadas (70s–80s, 90s–2000s, Clásicos, Modernos)',
      'Compatible con salas multijugador y Smart TV',
    ],
  },
  {
    key: 'pack_neon_frames',
    name: 'Pack Marcos Neón VIP',
    badge: 'Cosméticos de Lobby',
    icon: '✨',
    category: 'cosmetic',
    priceMxn: 19,
    priceUsd: '0.99',
    tagline: 'Destaca tu tarjeta en Live Party, Smart TV y Ranking de Amigos.',
    perks: [
      'Marco 👑 Dorado VIP con brillo animado',
      'Marco ✨ Neón Cyber magenta-púrpura',
      'Marco ⚡ Beta Pulse eléctrico',
    ],
  },
];

export const ALLOWED_LOBBY_FRAMES = new Set([
  'alpha_neon',
  'beta_pulse',
  'gold_vip',
  'cyber_pink',
]);

// GET /api/store/catalog — Returns catalog + user's persisted entitlements
storeRouter.get('/catalog', async (req: Request, res: Response) => {
  try {
    let ownedKeys: string[] = [];
    let isAlphaFounder = false;
    let equippedFrame: string | null = null;

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (token) {
      const verified = await verifyActiveSession(token).catch(() => null);
      if (verified?.user) {
        ownedKeys = verified.user.entitlements || (await getUserEntitlements(verified.user.id));
        isAlphaFounder = verified.user.isAlphaFounder !== false;
        equippedFrame = verified.user.equippedFrame ?? null;
      }
    }

    const ownedSet = new Set(ownedKeys);
    const hasPass = ownedSet.has('pass_all_access');

    const items = STORE_CATALOG.map((item) => ({
      ...item,
      owned: hasPass || ownedSet.has(item.key),
      freeRightNow: !STORE_PAYMENTS_LIVE || isAlphaFounder,
    }));

    return res.json({
      success: true,
      isAlphaPhase: !STORE_PAYMENTS_LIVE,
      isAlphaFounder,
      equippedFrame,
      ownedKeys,
      donationUrl: DONATION_URL,
      items,
    });
  } catch (err: any) {
    console.error('[store/catalog error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo cargar la tienda.' });
  }
});

// POST /api/store/claim — Persistently unlock an item on the user's account (free during Alpha/Beta)
storeRouter.post('/claim', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const itemKey = sanitizeString(req.body?.itemKey, 48);
    const item = STORE_CATALOG.find((i) => i.key === itemKey);
    if (!item) {
      return res.status(400).json({ success: false, error: 'Artículo de tienda no encontrado.' });
    }

    const isEligibleFree = !STORE_PAYMENTS_LIVE || req.user!.isAlphaFounder !== false;
    if (!isEligibleFree) {
      return res.status(402).json({
        success: false,
        requiresPayment: true,
        error: 'Este pack requiere compra en Google Play o Stripe.',
      });
    }

    const keysToGrant = item.includesKeys && item.includesKeys.length > 0 ? item.includesKeys : [item.key];
    for (const k of keysToGrant) {
      await pool.query(
        `INSERT IGNORE INTO user_entitlements (user_id, item_key, source, price_mxn)
         VALUES (?, ?, 'alpha_free', 0)`,
        [userId, k]
      );
    }

    const ownedKeys = await getUserEntitlements(userId);
    return res.status(201).json({
      success: true,
      itemKey: item.key,
      ownedKeys,
      message: `¡${item.name} guardado en tu cuenta de por vida!`,
    });
  } catch (err: any) {
    console.error('[store/claim error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudo reclamar este pack.' });
  }
});

// POST /api/store/claim-all-alpha — 1-tap claim for Alpha/Beta testers to save all current packs permanently
storeRouter.post('/claim-all-alpha', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const isEligibleFree = !STORE_PAYMENTS_LIVE || req.user!.isAlphaFounder !== false;
    if (!isEligibleFree) {
      return res.status(403).json({
        success: false,
        error: 'Este beneficio exclusivo es solo para verificadores Alpha y Beta.',
      });
    }

    const allKeys = STORE_CATALOG.map((i) => i.key);
    for (const k of allKeys) {
      await pool.query(
        `INSERT IGNORE INTO user_entitlements (user_id, item_key, source, price_mxn)
         VALUES (?, ?, 'alpha_free', 0)`,
        [userId, k]
      );
    }

    const ownedKeys = await getUserEntitlements(userId);
    return res.status(201).json({
      success: true,
      ownedKeys,
      message: '¡Todos los packs Alpha quedaron guardados en tu cuenta para siempre!',
    });
  } catch (err: any) {
    console.error('[store/claim-all-alpha error]:', err.message);
    return res.status(500).json({ success: false, error: 'No se pudieron reclamar los packs.' });
  }
});
