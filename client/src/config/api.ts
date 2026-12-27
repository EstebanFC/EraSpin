// Centralized API and Backend socket URL resolver
// Automatically detects environment variables (VITE_BACKEND_URL) or smart fallback.
import { Capacitor } from '@capacitor/core';

export function getBackendUrl(): string {
  // 1. Explicit environment variable set at build time (e.g. in Vercel)
  if (import.meta.env.VITE_BACKEND_URL) {
    return import.meta.env.VITE_BACKEND_URL.replace(/\/+$/, '');
  }

  // 2. If running native APK (Capacitor on Fire TV / Android TV), ALWAYS use production Railway backend
  if (Capacitor.isNativePlatform()) {
    return 'https://era-spin-server.up.railway.app';
  }

  // 3. If running in browser on localhost or local IP, use local backend port 4000
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'localhost' || host === '127.0.0.1' || host.startsWith('192.168.') || host.startsWith('10.')) {
      return `http://${host}:4000`;
    }
  }

  // 4. In cloud production (e.g. eraspin.app or custom domain), default to production Railway backend
  return 'https://era-spin-server.up.railway.app';
}

export function getPublicAppUrl(): string {
  if (import.meta.env.VITE_PUBLIC_APP_URL) {
    return import.meta.env.VITE_PUBLIC_APP_URL.replace(/\/+$/, '');
  }

  // Native APK / iOS / Smart TV runs on https://localhost internally — QR codes MUST point to public domain!
  if (Capacitor.isNativePlatform()) {
    return 'https://eraspin.app';
  }

  if (typeof window !== 'undefined') {
    return `${window.location.protocol}//${window.location.host}`;
  }

  return 'https://eraspin.app';
}

export function getApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${getBackendUrl()}${cleanPath}`;
}
