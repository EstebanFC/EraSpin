import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { Capacitor } from '@capacitor/core';
import { Socket } from 'socket.io-client';
import { getApiUrl } from '../config/api';
import { APP_VERSION } from '../config/version';
import { initGoogleSignIn, requestGoogleIdToken, signOutGoogleBestEffort } from '../lib/googleAuth';
import { setActiveConfettiStyle } from '../lib/confetti';
import { setActiveSfxPack } from '../lib/soundFx';
import { clearPendingReferralTag, getPendingReferralTag } from '../lib/referral';
import { unregisterCurrentPushToken } from '../lib/pushNotifications';
import { UserProfile } from '../types';

const TOKEN_STORAGE_KEY = 'eraspin_auth_token_v1';
const GUEST_STORAGE_KEY = 'eraspin_guest_mode_v1';

export const USER_AVATARS = ['🎵', '🎸', '🎤', '🎧', '🎷', '🎹', '🥁', '🔥', '🎺', '🎻', '🪩', '⚡', '👑', '🌟', '🚀', '🦄'];

interface AuthActionResult {
  success: boolean;
  cancelled?: boolean;
  error?: string;
  message?: string;
  retryAfterSeconds?: number;
  cooldownSeconds?: number;
}

interface AuthContextValue {
  user: UserProfile | null;
  token: string | null;
  isGuest: boolean;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<AuthActionResult>;
  loginWithGoogle: () => Promise<AuthActionResult>;
  register: (payload: {
    username: string;
    email: string;
    password: string;
    displayName?: string;
    avatar?: string;
  }) => Promise<AuthActionResult>;
  logout: () => Promise<void>;
  deleteAccount: (payload: string | { password?: string; confirmText?: string }) => Promise<AuthActionResult>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<AuthActionResult>;
  requestPasswordReset: (identifier: string) => Promise<AuthActionResult>;
  resetPassword: (payload: { identifier: string; code: string; newPassword: string }) => Promise<AuthActionResult>;
  continueAsGuest: () => void;
  exitGuestToAuth: () => void;
  updateProfile: (payload: {
    displayName?: string;
    avatar?: string;
    acceptFriendRequests?: boolean;
    equippedTitle?: string | null;
    equippedFrame?: string | null;
    equippedVinyl?: string | null;
    equippedNameStyle?: string | null;
    equippedConfetti?: string | null;
    equippedSfxPack?: string | null;
    equippedCardSkin?: string | null;
    avatarEffect?: string | null;
  }) => Promise<AuthActionResult>;
  refreshUser: () => Promise<void>;
  authFetch: (path: string, init?: RequestInit) => Promise<Response>;
}

function getClientPlatformHeader(): 'android' | 'ios' | 'tv' | 'web' {
  if (import.meta.env.VITE_APP_VARIANT === 'tv') return 'tv';
  if (Capacitor.isNativePlatform()) {
    const p = Capacitor.getPlatform();
    if (p === 'ios') return 'ios';
    if (p === 'android') return 'android';
  }
  return 'web';
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ socket: Socket | null; isSocketConnected: boolean; children: React.ReactNode }> = ({
  socket,
  isSocketConnected,
  children,
}) => {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [token, setToken] = useState<string | null>(() => {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const [isGuest, setIsGuest] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(GUEST_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const tokenRef = useRef<string | null>(token);
  tokenRef.current = token;

  const purgeStoredSession = useCallback(() => {
    try {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    setToken(null);
    setUser(null);
  }, []);

  const authFetch = useCallback(async (path: string, init: RequestInit = {}) => {
    const headers = new Headers(init.headers || {});
    if (!headers.has('Content-Type') && init.body) {
      headers.set('Content-Type', 'application/json');
    }
    headers.set('X-App-Platform', getClientPlatformHeader());
    headers.set('X-App-Version', APP_VERSION);
    const currentToken = tokenRef.current;
    if (currentToken) {
      headers.set('Authorization', `Bearer ${currentToken}`);
    }
    const res = await fetch(getApiUrl(path), { ...init, headers });
    if (res.status === 401 && currentToken) {
      purgeStoredSession();
    }
    return res;
  }, [purgeStoredSession]);

  const refreshUser = useCallback(async () => {
    const currentToken = tokenRef.current;
    if (!currentToken) {
      setUser(null);
      setIsLoading(false);
      return;
    }
    try {
      const res = await fetch(getApiUrl('/api/auth/me'), {
        headers: {
          Authorization: `Bearer ${currentToken}`,
          'X-App-Platform': getClientPlatformHeader(),
          'X-App-Version': APP_VERSION,
        },
      });
      if (!res.ok) {
        purgeStoredSession();
        return;
      }
      const data = await res.json();
      if (data?.success && data.user) {
        setUser(data.user);
        setIsGuest(false);
      } else {
        purgeStoredSession();
      }
    } catch {
      // Keep token on transient offline error so user isn't forcibly signed out offline
    } finally {
      setIsLoading(false);
    }
  }, [purgeStoredSession]);

  // Verify persisted session against server on mount and initialize Google OAuth plugin early (handles web OAuth popups)
  useEffect(() => {
    refreshUser();
    initGoogleSignIn().catch(() => {
      // Ignore lazy init failure until user clicks Google Sign-In
    });
  }, [refreshUser]);

  // Sync user's equipped confetti & SFX pack globally for all game screens
  useEffect(() => {
    setActiveConfettiStyle(user?.equippedConfetti ?? null);
    setActiveSfxPack(user?.equippedSfxPack ?? null);
  }, [user?.equippedConfetti, user?.equippedSfxPack]);

  // Bind socket to authenticated user for live presence, invites & XP sync
  useEffect(() => {
    if (!socket || !isSocketConnected) return;
    if (token && user) {
      socket.emit('auth_socket', { token });
    }
  }, [socket, isSocketConnected, token, user?.id]);

  // Listen to real-time XP / stats updates after matches finish
  useEffect(() => {
    if (!socket) return;
    const handleProfileUpdated = (payload: { user?: UserProfile }) => {
      if (payload?.user) {
        setUser(payload.user);
      }
    };
    socket.on('profile_updated', handleProfileUpdated);
    return () => {
      socket.off('profile_updated', handleProfileUpdated);
    };
  }, [socket]);

  const login = useCallback(async (identifier: string, password: string): Promise<AuthActionResult> => {
    try {
      const res = await fetch(getApiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data.token || !data.user) {
        return {
          success: false,
          error: data?.error || 'Usuario/correo o contraseña incorrectos.',
          retryAfterSeconds: data?.retryAfterSeconds,
        };
      }
      try {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        sessionStorage.removeItem(GUEST_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      setToken(data.token);
      setUser(data.user);
      setIsGuest(false);
      return { success: true };
    } catch {
      return { success: false, error: 'Sin conexión con el servidor. Verifica tu internet.' };
    }
  }, []);

  const loginWithGoogle = useCallback(async (): Promise<AuthActionResult> => {
    const googleRes = await requestGoogleIdToken();
    if (googleRes.cancelled) {
      return { success: false, cancelled: true };
    }
    if (!googleRes.idToken) {
      return {
        success: false,
        error: googleRes.error || 'No se pudo iniciar sesión con Google.',
      };
    }

    try {
      const pendingRef = getPendingReferralTag();
      const res = await fetch(getApiUrl('/api/auth/google'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken: googleRes.idToken,
          ...(pendingRef ? { referralTag: pendingRef } : {}),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success || !data.token || !data.user) {
        return {
          success: false,
          error: data?.error || 'No se pudo verificar tu cuenta de Google.',
          retryAfterSeconds: data?.retryAfterSeconds,
        };
      }
      clearPendingReferralTag();
      try {
        localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
        sessionStorage.removeItem(GUEST_STORAGE_KEY);
      } catch {
        // ignore storage errors
      }
      setToken(data.token);
      setUser(data.user);
      setIsGuest(false);
      return { success: true };
    } catch {
      return { success: false, error: 'Sin conexión con el servidor. Verifica tu internet.' };
    }
  }, []);

  const register = useCallback(
    async (payload: {
      username: string;
      email: string;
      password: string;
      displayName?: string;
      avatar?: string;
    }): Promise<AuthActionResult> => {
      try {
        const pendingRef = getPendingReferralTag();
        const res = await fetch(getApiUrl('/api/auth/register'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...payload,
            ...(pendingRef ? { referralTag: pendingRef } : {}),
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success || !data.token || !data.user) {
          return {
            success: false,
            error: data?.error || 'No se pudo crear la cuenta.',
            retryAfterSeconds: data?.retryAfterSeconds,
          };
        }
        clearPendingReferralTag();
        try {
          localStorage.setItem(TOKEN_STORAGE_KEY, data.token);
          sessionStorage.removeItem(GUEST_STORAGE_KEY);
        } catch {
          // ignore
        }
        setToken(data.token);
        setUser(data.user);
        setIsGuest(false);
        return { success: true };
      } catch {
        return { success: false, error: 'Sin conexión con el servidor. Verifica tu internet.' };
      }
    },
    []
  );

  const logout = useCallback(async () => {
    const currentToken = tokenRef.current;
    if (socket) {
      socket.emit('logout_socket');
    }
    if (currentToken) {
      await unregisterCurrentPushToken(currentToken);
      try {
        await fetch(getApiUrl('/api/auth/logout'), {
          method: 'POST',
          headers: { Authorization: `Bearer ${currentToken}` },
        });
      } catch {
        // Best-effort server-side revocation even if offline
      }
    }
    void signOutGoogleBestEffort();
    try {
      sessionStorage.removeItem(GUEST_STORAGE_KEY);
    } catch {
      // ignore
    }
    setIsGuest(false);
    purgeStoredSession();
  }, [socket, purgeStoredSession]);

  const deleteAccount = useCallback(
    async (payload: string | { password?: string; confirmText?: string }): Promise<AuthActionResult> => {
      const currentToken = tokenRef.current;
      if (!currentToken) {
        return { success: false, error: 'Debes iniciar sesión para eliminar tu cuenta.' };
      }
      const bodyPayload = typeof payload === 'string' ? { password: payload } : payload;
      try {
        const res = await fetch(getApiUrl('/api/auth/account'), {
          method: 'DELETE',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${currentToken}`,
          },
          body: JSON.stringify(bodyPayload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          return {
            success: false,
            error: data?.error || 'No se pudo eliminar la cuenta.',
            retryAfterSeconds: data?.retryAfterSeconds,
          };
        }
        if (socket) {
          socket.emit('logout_socket');
        }
        void signOutGoogleBestEffort();
        try {
          sessionStorage.removeItem(GUEST_STORAGE_KEY);
        } catch {
          // ignore
        }
        setIsGuest(false);
        purgeStoredSession();
        return { success: true };
      } catch {
        return { success: false, error: 'Sin conexión con el servidor. Intenta de nuevo.' };
      }
    },
    [socket, purgeStoredSession]
  );

  const changePassword = useCallback(
    async (currentPassword: string, newPassword: string): Promise<AuthActionResult> => {
      try {
        const res = await authFetch('/api/auth/change-password', {
          method: 'POST',
          body: JSON.stringify({ currentPassword, newPassword }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          return {
            success: false,
            error: data?.error || 'No se pudo cambiar la contraseña.',
            retryAfterSeconds: data?.retryAfterSeconds,
          };
        }
        return { success: true };
      } catch {
        return { success: false, error: 'Sin conexión con el servidor.' };
      }
    },
    [authFetch]
  );

  const requestPasswordReset = useCallback(async (identifier: string): Promise<AuthActionResult> => {
    try {
      const res = await fetch(getApiUrl('/api/auth/forgot-password'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.success) {
        return {
          success: false,
          error: data?.error || 'No se pudo enviar el código de recuperación.',
          retryAfterSeconds: data?.retryAfterSeconds,
        };
      }
      return {
        success: true,
        message: data?.message,
        cooldownSeconds: data?.cooldownSeconds,
      };
    } catch {
      return { success: false, error: 'Sin conexión con el servidor. Verifica tu internet.' };
    }
  }, []);

  const resetPassword = useCallback(
    async (payload: { identifier: string; code: string; newPassword: string }): Promise<AuthActionResult> => {
      try {
        const res = await fetch(getApiUrl('/api/auth/reset-password'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) {
          return {
            success: false,
            error: data?.error || 'No se pudo restablecer la contraseña.',
            retryAfterSeconds: data?.retryAfterSeconds,
          };
        }
        // Purge any stale local session or guest flag so user lands cleanly on Login
        try {
          sessionStorage.removeItem(GUEST_STORAGE_KEY);
        } catch {
          // ignore
        }
        setIsGuest(false);
        purgeStoredSession();
        return {
          success: true,
          message: data?.message,
        };
      } catch {
        return { success: false, error: 'Sin conexión con el servidor. Verifica tu internet.' };
      }
    },
    [purgeStoredSession]
  );

  const continueAsGuest = useCallback(() => {
    try {
      sessionStorage.setItem(GUEST_STORAGE_KEY, '1');
    } catch {
      // ignore
    }
    setIsGuest(true);
  }, []);

  const exitGuestToAuth = useCallback(() => {
    try {
      sessionStorage.removeItem(GUEST_STORAGE_KEY);
    } catch {
      // ignore
    }
    setIsGuest(false);
  }, []);

  const updateProfile = useCallback(
    async (payload: {
      displayName?: string;
      avatar?: string;
      acceptFriendRequests?: boolean;
      equippedTitle?: string | null;
      equippedFrame?: string | null;
      equippedVinyl?: string | null;
      equippedNameStyle?: string | null;
      equippedConfetti?: string | null;
      avatarEffect?: string | null;
    }): Promise<AuthActionResult> => {
      try {
        const res = await authFetch('/api/auth/profile', {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success || !data.user) {
          return { success: false, error: data?.error || 'No se pudo guardar el perfil.' };
        }
        setUser(data.user);
        return { success: true };
      } catch {
        return { success: false, error: 'Error de conexión al guardar.' };
      }
    },
    [authFetch]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isGuest,
        isLoading,
        isAuthenticated: Boolean(user && token),
        login,
        loginWithGoogle,
        register,
        logout,
        deleteAccount,
        changePassword,
        requestPasswordReset,
        resetPassword,
        continueAsGuest,
        exitGuestToAuth,
        updateProfile,
        refreshUser,
        authFetch,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
