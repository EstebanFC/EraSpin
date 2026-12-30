export interface AppVersionPayload {
  latestVersion: string;
  minSupportedVersion: string;
  releaseNotes: string;
  downloads: {
    mobile: string;
    tv: string;
    playStore: string;
    appStore: string;
    releasesPage: string;
  };
}

const DEFAULT_VERSION = '1.1.6';
const GITHUB_REPO = 'EstebanFC/EraSpin';

export function getLatestAppVersion(): string {
  return (process.env.LATEST_APP_VERSION || DEFAULT_VERSION).replace(/^v/i, '').trim();
}

export function getMinSupportedVersion(): string {
  return (process.env.MIN_SUPPORTED_VERSION || DEFAULT_VERSION).replace(/^v/i, '').trim();
}

export function getReleaseNotes(): string {
  return (
    process.env.UPDATE_RELEASE_NOTES ||
    'Notificaciones push de invitaciones y actualizaciones, actualizador directo en la app, EraGems y Cajas Misteriosas, Quiz Relámpago, Ruleta Diaria, Live Party mejorado y avatares SVG unificados.'
  );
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

export function isVersionSupported(clientVersion?: string | null): boolean {
  if (!clientVersion) return false;
  return compareSemver(clientVersion, getMinSupportedVersion()) >= 0;
}

export function getAppVersionPayload(): AppVersionPayload {
  const latest = getLatestAppVersion();
  const minSupported = getMinSupportedVersion();
  const tag = `v${latest}`;
  return {
    latestVersion: latest,
    minSupportedVersion: minSupported,
    releaseNotes: getReleaseNotes(),
    downloads: {
      mobile: `https://github.com/${GITHUB_REPO}/releases/download/${tag}/EraSpin-Mobile-${tag}.apk`,
      tv: `https://github.com/${GITHUB_REPO}/releases/download/${tag}/EraSpin-TV-${tag}.apk`,
      playStore:
        process.env.PLAY_STORE_URL ||
        'https://play.google.com/store/apps/details?id=com.eraspin.mobile',
      appStore:
        process.env.APP_STORE_URL ||
        'https://apps.apple.com/app/eraspin',
      releasesPage: `https://github.com/${GITHUB_REPO}/releases/latest`,
    },
  };
}
