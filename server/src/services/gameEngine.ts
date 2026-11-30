import { TimelineCard, Song } from '../types/index.js';

/**
 * Normalizes a string by converting to lowercase, removing accents/diacritics,
 * stripping common noise (parentheses, feat, remaster, radio edit), and trimming spaces.
 */
export function normalizeString(str: string): string {
  if (!str) return '';
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // remove diacritics/accents
    .replace(/\(.*?\)/g, '') // remove (feat. x), (remix), (remastered), etc.
    .replace(/\[.*?\]/g, '') // remove [brackets]
    .replace(/\b(feat|ft|featuring|remix|en vivo|remastered|version|radio edit)\b/g, '')
    .replace(/[^a-z0-9\s]/g, '') // remove punctuation
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Calculates Levenshtein Distance between two strings.
 */
function levenshteinDistance(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));

  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1];
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]);
      }
    }
  }

  return dp[m][n];
}

/**
 * Computes similarity ratio between 0 and 1.
 */
export function calculateSimilarity(input: string, target: string): number {
  const normInput = normalizeString(input);
  const normTarget = normalizeString(target);

  if (!normInput || !normTarget) return 0;
  if (normInput === normTarget) return 1;

  if (normTarget.includes(normInput) && normInput.length >= 4) {
    const ratio = normInput.length / normTarget.length;
    if (ratio >= 0.7) return Math.max(0.85, ratio);
  }
  if (normInput.includes(normTarget) && normTarget.length >= 4) {
    const ratio = normTarget.length / normInput.length;
    if (ratio >= 0.7) return Math.max(0.85, ratio);
  }

  const distance = levenshteinDistance(normInput, normTarget);
  const maxLength = Math.max(normInput.length, normTarget.length);
  return 1 - distance / maxLength;
}

export function isFuzzyMatch(input: string, target: string, threshold = 0.95): {
  isMatch: boolean;
  similarity: number;
} {
  const similarity = calculateSimilarity(input, target);
  return {
    isMatch: similarity >= threshold,
    similarity: Math.round(similarity * 100),
  };
}

/**
 * Validates if a song with targetYear can be inserted at targetIndex in the timeline.
 * The timeline is sorted chronologically ascending: [t0, t1, t2, ...]
 */
export function isValidTimelinePlacement(
  timeline: TimelineCard[],
  targetIndex: number,
  targetYear: number
): boolean {
  if (targetIndex < 0 || targetIndex > timeline.length) {
    return false;
  }

  if (timeline.length === 0) {
    return true;
  }

  if (targetIndex > 0) {
    const leftNeighbor = timeline[targetIndex - 1];
    if (leftNeighbor.year > targetYear) {
      return false;
    }
  }

  if (targetIndex < timeline.length) {
    const rightNeighbor = timeline[targetIndex];
    if (rightNeighbor.year < targetYear) {
      return false;
    }
  }

  return true;
}

export function insertCardIntoTimeline(
  timeline: TimelineCard[],
  targetIndex: number,
  card: TimelineCard
): TimelineCard[] {
  const newTimeline = [...timeline];
  newTimeline.splice(targetIndex, 0, card);
  return newTimeline;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}
