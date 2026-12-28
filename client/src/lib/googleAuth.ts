import { SocialLogin } from '@capgo/capacitor-social-login';
import { Capacitor } from '@capacitor/core';

export const GOOGLE_WEB_CLIENT_ID = (
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  '679769659377-dv4lmbsvd9lodvuk1qhlnn3rjcjd3cc5.apps.googleusercontent.com'
).trim();

let initPromise: Promise<void> | null = null;

export function initGoogleSignIn(): Promise<void> {
  if (initPromise) return initPromise;

  const webRedirectUrl =
    typeof window !== 'undefined' && !Capacitor.isNativePlatform()
      ? window.location.origin
      : 'https://eraspin.app';

  initPromise = SocialLogin.initialize({
    google: {
      webClientId: GOOGLE_WEB_CLIENT_ID,
      mode: 'online',
      redirectUrl: webRedirectUrl,
      // Recommended for stock BridgeActivity on Android: avoids AuthorizationClient hang and returns idToken directly
      skipAuthOnlyAuthorizationAfterSignIn: true,
    } as any,
  }).catch((err) => {
    // Allow retry if initialization failed transiently
    initPromise = null;
    throw err;
  });

  return initPromise;
}

export interface GoogleSignInOutcome {
  idToken?: string;
  cancelled?: boolean;
  error?: string;
}

function isUserCancelledError(err: any): boolean {
  const code = String(err?.code || '').toUpperCase();
  const msg = String(err?.message || err || '').toLowerCase();
  return (
    code.includes('CANCEL') ||
    msg.includes('cancel') ||
    msg.includes('popup closed') ||
    msg.includes('dismissed') ||
    msg.includes('user_cancelled')
  );
}

export async function requestGoogleIdToken(): Promise<GoogleSignInOutcome> {
  try {
    await initGoogleSignIn();
    // Important: do NOT pass custom scopes array on stock BridgeActivity (email/profile/openid are included by default)
    const response: any = await SocialLogin.login({
      provider: 'google',
      options: {},
    });

    const idToken: string | undefined = response?.result?.idToken;
    if (!idToken || typeof idToken !== 'string') {
      return {
        error: 'Google no devolvió un token de verificación. Intenta de nuevo.',
      };
    }

    return { idToken };
  } catch (err: any) {
    if (isUserCancelledError(err)) {
      return { cancelled: true };
    }
    const rawMsg = String(err?.message || '').toLowerCase();
    if (rawMsg.includes('failed to open popup')) {
      return {
        error: 'Tu navegador bloqueó la ventana de Google. Permite ventanas emergentes e intenta de nuevo.',
      };
    }
    if (rawMsg.includes('no credential') || rawMsg.includes('no account')) {
      return {
        error: 'Agrega una cuenta de Google en los ajustes de tu teléfono para continuar.',
      };
    }
    if (rawMsg.includes('reauth') || rawMsg.includes('[16]')) {
      return {
        error: 'Google pidió re-verificar tu cuenta (código 16). Intenta de nuevo en unos minutos o inicia con tu correo.',
      };
    }
    if (rawMsg.includes('28444') || rawMsg.includes('28404') || rawMsg.includes('developer console')) {
      return {
        error: 'Error de firma OAuth de Google Play (código 28444). Intenta de nuevo en unos minutos.',
      };
    }
    return {
      error: 'No se pudo completar el inicio de sesión con Google. Intenta de nuevo.',
    };
  }
}

export async function signOutGoogleBestEffort(): Promise<void> {
  try {
    await initGoogleSignIn();
    await SocialLogin.logout({ provider: 'google' });
  } catch {
    // Ignore if user was not signed in with Google
  }
}
