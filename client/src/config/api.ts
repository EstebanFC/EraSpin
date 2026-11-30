// Centralized API and Backend socket URL resolver
// Automatically detects environment variables (VITE_BACKEND_URL) or falls back to current host port 4000.

export function getBackendUrl(): string {
  if (import.meta.env.VITE_BACKEND_URL) {
    return import.meta.env.VITE_BACKEND_URL.replace(/\/+$/, '');
  }
  const host = typeof window !== 'undefined' ? window.location.hostname || 'localhost' : 'localhost';
  return `http://${host}:4000`;
}

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${getBackendUrl()}${cleanPath}`;
}
