declare const __APP_VERSION__: string | undefined;

export const APP_VERSION: string =
  typeof __APP_VERSION__ !== 'undefined' && __APP_VERSION__ ? __APP_VERSION__ : '1.1.0';

export interface AppVersionInfo {
  latestVersion: string;
  minSupportedVersion: string;
  releaseNotes: string;
  downloads: {
    mobile: string;
    tv: string;
    releasesPage: string;
  };
  isForceUpdate?: boolean;
  hasOptionalUpdate?: boolean;
}

/**
 * Compares two semantic version strings (e.g. "1.0.0" vs "1.1.0").
 * Returns -1 if a < b, 0 if a === b, 1 if a > b.
 */
export function compareSemver(a?: string | null, b?: string | null): number {
  const parse = (v?: string | null): [number, number, number] => {
    if (!v || typeof v !== 'string') return [0, 0, 0];
    const clean = v.replace(/^v/i, '').split('-')[0].trim();
    const parts = clean.split('.').map((n) => {
      const parsed = parseInt(n, 10);
      return Number.isNaN(parsed) ? 0 : parsed;
    });
    return [parts[0] || 0, parts[1] || 0, parts[2] || 0];
  };

  const [aMaj, aMin, aPat] = parse(a);
  const [bMaj, bMin, bPat] = parse(b);

  if (aMaj !== bMaj) return aMaj < bMaj ? -1 : 1;
  if (aMin !== bMin) return aMin < bMin ? -1 : 1;
  if (aPat !== bPat) return aPat < bPat ? -1 : 1;
  return 0;
}
