import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Disc3, AlertTriangle, UserPlus, Check, X } from 'lucide-react';
import { HomeScreen } from './pages/HomeScreen';
import { PassAndPlayScreen } from './pages/PassAndPlayScreen';
import { RoyalRumbleHostScreen } from './pages/RoyalRumbleHostScreen';
import { RoyalRumblePlayerScreen } from './pages/RoyalRumblePlayerScreen';
import { TvScreen } from './pages/TvScreen';
import { AuthScreen, InitialResetParams } from './pages/AuthScreen';
import { FriendsScreen } from './pages/FriendsScreen';
import { ProfileScreen } from './pages/ProfileScreen';
import { StoreScreen } from './pages/StoreScreen';
import { AdminScreen } from './pages/AdminScreen';
import { DailyChallengeScreen } from './pages/DailyChallengeScreen';
import { SoloEndlessScreen } from './pages/SoloEndlessScreen';
import { DuelScreen } from './pages/DuelScreen';
import { BlitzQuizScreen } from './pages/BlitzQuizScreen';
import { PrivacyPolicyScreen, LegalPageMode } from './pages/PrivacyPolicyScreen';
import { BottomNavBar, HubTab } from './components/BottomNavBar';
import { MatchInviteBanner } from './components/MatchInviteBanner';
import { AvatarVisual } from './components/AvatarVisual';
import { playBonus } from './lib/soundFx';
import { UpdateRequiredScreen, OptionalUpdateBanner } from './components/UpdateRequiredScreen';
import { ConnectionBanner } from './components/ConnectionBanner';
import { FloatingSupportButton } from './components/FloatingSupportButton';
import { AuthProvider, useAuth } from './context/AuthContext';
import { savePendingReferralTag } from './lib/referral';
import { initNativePushNotifications, showWebBackgroundNotification } from './lib/pushNotifications';
import { triggerNativeInAppUpdate } from './lib/inAppUpdate';
import { useSocket } from './hooks/useSocket';
import { useAppVersion } from './hooks/useAppVersion';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { PartyGameMode, MatchInvite } from './types';
import { Socket } from 'socket.io-client';

type AppScreen =
  | 'home'
  | 'store'
  | 'friends'
  | 'profile'
  | 'admin'
  | 'daily_challenge'
  | 'solo_endless'
  | 'duel'
  | 'blitz_quiz'
  | 'pass_and_play'
  | 'royal_rumble_host'
  | 'royal_rumble_player'
  | 'tv'
  | 'privacy'
  | 'terms'
  | 'delete_account';

function getInitialLegalScreen(): LegalPageMode | null {
  if (typeof window === 'undefined') return null;
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  if (path === '/privacy' || path === '/privacidad') return 'privacy';
  if (path === '/terms' || path === '/terminos') return 'terms';
  if (path === '/delete-account' || path === '/eliminar-cuenta') return 'delete_account';
  return null;
}

function getInitialResetParams(): InitialResetParams | null {
  if (typeof window === 'undefined') return null;
  const path = window.location.pathname.toLowerCase().replace(/\/+$/, '');
  if (path === '/reset-password' || path === '/restablecer-contrasena') {
    const params = new URLSearchParams(window.location.search);
    return {
      email: (params.get('email') || '').trim().slice(0, 120),
      code: (params.get('code') || '').replace(/\D/g, '').slice(0, 6),
    };
  }
  return null;
}

function isTvEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const isTvUrl = path === '/tv' || params.has('tv') || params.get('mode') === 'tv';
  if (isTvUrl) return true;

  // Explicit build-time APK variant takes precedence!
  const buildVariant = import.meta.env.VITE_APP_VARIANT;
  if (buildVariant === 'tv') return true;
  if (buildVariant === 'mobile') return false;

  const ua = navigator.userAgent.toLowerCase();
  const isTvUA =
    ua.includes('tv') ||
    ua.includes('aft') ||
    ua.includes('leanback') ||
    ua.includes('googletv') ||
    ua.includes('boxee');

  // Native app on a large screen without touch -> Android TV / Fire TV
  const isLargeNoTouch = Capacitor.isNativePlatform() && !('ontouchstart' in window) && window.innerWidth >= 960;

  return isTvUA || isLargeNoTouch;
}

const AppContent: React.FC<{ socket: Socket | null; isSocketConnected: boolean }> = ({
  socket,
  isSocketConnected,
}) => {
  const { user, isAuthenticated, isGuest, isLoading, authFetch } = useAuth();
  const {
    status: versionStatus,
    versionInfo,
    checking: checkingVersion,
    nativeDownloading,
    nativeDownloadPercent,
    nativeUpdateReady,
    completeDownloadedUpdate,
    recheck: recheckVersion,
  } = useAppVersion(socket);
  const [optionalUpdateDismissed, setOptionalUpdateDismissed] = useState(false);
  const [pendingResetParams, setPendingResetParams] = useState<InitialResetParams | null>(() =>
    getInitialResetParams()
  );
  const [screen, setScreen] = useState<AppScreen>(() => {
    const legal = getInitialLegalScreen();
    if (legal) return legal;
    if (isTvEnvironment()) {
      return 'tv';
    }
    return 'home';
  });
  const [returnScreenFromLegal, setReturnScreenFromLegal] = useState<AppScreen>('home');

  const openLegalPage = (mode: LegalPageMode, from?: AppScreen) => {
    if (from && from !== 'privacy' && from !== 'terms' && from !== 'delete_account') {
      setReturnScreenFromLegal(from);
    }
    setScreen(mode);
    if (typeof window !== 'undefined' && !Capacitor.isNativePlatform()) {
      const targetPath = mode === 'privacy' ? '/privacy' : mode === 'terms' ? '/terms' : '/delete-account';
      window.history.pushState({}, '', targetPath);
    }
  };

  const closeLegalPage = () => {
    setScreen(returnScreenFromLegal);
    if (typeof window !== 'undefined' && !Capacitor.isNativePlatform()) {
      window.history.pushState({}, '', '/');
    }
  };
  const [joinCode, setJoinCode] = useState<string>('');
  const [duelCode, setDuelCode] = useState<string>('');
  const [pendingPartyInviteIds, setPendingPartyInviteIds] = useState<number[]>([]);
  const [pendingAddFriendTag, setPendingAddFriendTag] = useState<string>(() => {
    try {
      return sessionStorage.getItem('eraspin_pending_add_friend') || '';
    } catch {
      return '';
    }
  });
  const [autoJoinInvite, setAutoJoinInvite] = useState<boolean>(false);
  const [selectedPartyMode, setSelectedPartyMode] = useState<PartyGameMode>('classic');
  const [activeInvite, setActiveInvite] = useState<MatchInvite | null>(null);
  const [incomingFriendAlert, setIncomingFriendAlert] = useState<{
    friendshipId?: number;
    displayName: string;
    friendTag?: string;
    avatar: string;
    avatarEffect?: string | null;
  } | null>(null);
  const [incomingFriendsCount, setIncomingFriendsCount] = useState<number>(0);
  const [showExitMatchConfirm, setShowExitMatchConfirm] = useState<boolean>(false);
  const [showBackExitToast, setShowBackExitToast] = useState<boolean>(false);

  const screenRef = useRef<AppScreen>(screen);
  screenRef.current = screen;
  const showExitMatchConfirmRef = useRef<boolean>(showExitMatchConfirm);
  showExitMatchConfirmRef.current = showExitMatchConfirm;
  const lastBackPressAtRef = useRef<number>(0);
  const backToastTimerRef = useRef<number | null>(null);

  const isGameScreen = (s: AppScreen) =>
    s === 'pass_and_play' ||
    s === 'royal_rumble_host' ||
    s === 'royal_rumble_player' ||
    s === 'daily_challenge' ||
    s === 'solo_endless' ||
    s === 'duel' ||
    s === 'blitz_quiz';

  // Clean sensitive reset code out of the browser URL right away
  useEffect(() => {
    if (!pendingResetParams || typeof window === 'undefined' || Capacitor.isNativePlatform()) return;
    if (window.location.pathname !== '/' || window.location.search) {
      window.history.replaceState({}, '', '/');
    }
  }, [pendingResetParams]);

  // Check URL query parameters on load for QR-code direct joins (?join=A4X9)
  useEffect(() => {
    const path = window.location.pathname.toLowerCase();
    const params = new URLSearchParams(window.location.search);

    if (path === '/tv' || params.has('tv') || params.get('mode') === 'tv') {
      setScreen('tv');
      return;
    }

    const codeParam = params.get('join');
    if (codeParam) {
      setJoinCode(codeParam.toUpperCase());
      setAutoJoinInvite(false);
      setScreen('royal_rumble_player');
      return;
    }

    const duelParam = params.get('duel');
    if (duelParam) {
      setDuelCode(duelParam.trim().toUpperCase());
      setScreen('duel');
      return;
    }

    const refParam = params.get('ref');
    if (refParam) {
      savePendingReferralTag(refParam);
      if (!Capacitor.isNativePlatform()) {
        window.history.replaceState({}, '', '/');
      }
    }

    const addFriendParam = params.get('addFriend');
    if (addFriendParam) {
      const cleanTag = addFriendParam.trim().slice(0, 40);
      if (cleanTag) {
        setPendingAddFriendTag(cleanTag);
        try {
          sessionStorage.setItem('eraspin_pending_add_friend', cleanTag);
        } catch {
          // ignore
        }
        setScreen('friends');
        if (!Capacitor.isNativePlatform()) {
          window.history.replaceState({}, '', '/');
        }
      }
    }
  }, []);

  // Once user signs in after opening ?addFriend=..., jump straight to Friends tab
  useEffect(() => {
    if (isAuthenticated && pendingAddFriendTag && screen === 'home') {
      setScreen('friends');
    }
  }, [isAuthenticated, pendingAddFriendTag, screen]);

  // Fetch initial incoming friend requests badge & any recent pending match invites
  const refreshSocialBadges = useCallback(async () => {
    if (!isAuthenticated) {
      setIncomingFriendsCount(0);
      setActiveInvite(null);
      return;
    }
    try {
      const [friendsRes, invitesRes] = await Promise.all([
        authFetch('/api/social/friends'),
        authFetch('/api/social/invites'),
      ]);
      const friendsData = await friendsRes.json().catch(() => null);
      if (friendsData?.success) {
        setIncomingFriendsCount((friendsData.incoming || []).length);
      }
      const invitesData = await invitesRes.json().catch(() => null);
      if (invitesData?.success && Array.isArray(invitesData.invites) && invitesData.invites.length > 0) {
        setActiveInvite(invitesData.invites[0]);
      }
    } catch {
      // ignore offline
    }
  }, [isAuthenticated, authFetch]);

  useEffect(() => {
    refreshSocialBadges();
  }, [refreshSocialBadges]);

  // Register native push notifications (FCM / APNs) once signed in & handle notification taps
  useEffect(() => {
    if (!isAuthenticated || !user) return;
    void initNativePushNotifications(authFetch, (action) => {
      if (action.type === 'match_invite' && action.roomCode) {
        if (action.inviteId && socket) {
          socket.emit('respond_match_invite', { inviteId: action.inviteId, action: 'accept' });
        }
        setActiveInvite(null);
        setJoinCode(action.roomCode.toUpperCase());
        setAutoJoinInvite(true);
        setScreen('royal_rumble_player');
      } else if (action.type === 'friend_request') {
        setScreen('friends');
      } else if (action.type === 'app_update') {
        setOptionalUpdateDismissed(false);
        void recheckVersion();
        void triggerNativeInAppUpdate(
          'flexible',
          'https://play.google.com/store/apps/details?id=com.eraspin.mobile'
        );
      }
    });
  }, [isAuthenticated, user?.id, authFetch, socket, recheckVersion]);

  // Listen to real-time match invites & friend requests on Socket.io
  useEffect(() => {
    if (!socket || !isAuthenticated) return;

    const onInviteReceived = (invite: MatchInvite) => {
      setActiveInvite(invite);
      playBonus();
      showWebBackgroundNotification(
        '🎮 ¡Te invitaron a EraSpin Live!',
        `${invite.sender.displayName} te invitó a la sala ${invite.roomCode}. Haz clic para entrar.`,
        () => {
          setActiveInvite(null);
          setJoinCode(invite.roomCode.toUpperCase());
          setAutoJoinInvite(true);
          setScreen('royal_rumble_player');
        }
      );
    };

    const onFriendRequestReceived = (payload?: {
      friendshipId?: number;
      from?: {
        displayName?: string;
        friendTag?: string;
        avatar?: string;
        avatarEffect?: string | null;
      };
    }) => {
      setIncomingFriendsCount((prev) => prev + 1);
      playBonus();
      const senderName = payload?.from?.displayName || 'Un jugador';
      setIncomingFriendAlert({
        friendshipId: payload?.friendshipId,
        displayName: senderName,
        friendTag: payload?.from?.friendTag,
        avatar: payload?.from?.avatar || '🎵',
        avatarEffect: payload?.from?.avatarEffect || null,
      });
      showWebBackgroundNotification(
        '👋 Nueva solicitud de amistad',
        `${senderName} quiere agregarte en EraSpin.`,
        () => setScreen('friends')
      );
    };

    socket.on('match_invite_received', onInviteReceived);
    socket.on('friend_request_received', onFriendRequestReceived);

    return () => {
      socket.off('match_invite_received', onInviteReceived);
      socket.off('friend_request_received', onFriendRequestReceived);
    };
  }, [socket, isAuthenticated]);

  const handleAcceptInvite = (invite: MatchInvite) => {
    if (socket) {
      socket.emit('respond_match_invite', { inviteId: invite.inviteId, action: 'accept' });
    }
    setActiveInvite(null);
    setJoinCode(invite.roomCode.toUpperCase());
    setAutoJoinInvite(true);
    setScreen('royal_rumble_player');
  };

  const handleDeclineInvite = (invite: MatchInvite) => {
    if (socket) {
      socket.emit('respond_match_invite', { inviteId: invite.inviteId, action: 'decline' });
    }
    setActiveInvite(null);
  };

  // Hardware Back Button & Gesture Navigation (Android Mobile, Gesture Nav & Android TV)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let isListenerActive = true;

    const setupBackButton = async () => {
      const listener = await CapApp.addListener('backButton', () => {
        if (!isListenerActive) return;

        // If a mandatory update is active, prevent bypassing it with the hardware back button
        if (versionStatus === 'force_update') {
          return;
        }

        const currentScreen = screenRef.current;

        // If exit-match confirmation dialog is open, pressing Back cancels it (stay in match!)
        if (showExitMatchConfirmRef.current) {
          setShowExitMatchConfirm(false);
          return;
        }

        // Legal pages return cleanly to previous screen
        if (currentScreen === 'privacy' || currentScreen === 'terms' || currentScreen === 'delete_account') {
          setScreen(returnScreenFromLegal);
          return;
        }

        // Active match / game screens: NEVER kick user out abruptly; ask for confirmation first!
        if (isGameScreen(currentScreen)) {
          setShowExitMatchConfirm(true);
          return;
        }

        // Secondary hub tabs go back to Home
        if (currentScreen === 'store' || currentScreen === 'friends' || currentScreen === 'profile') {
          setScreen('home');
          return;
        }

        // TV mode
        if (currentScreen === 'tv') {
          if (!isTvEnvironment()) {
            setScreen('home');
            return;
          }
        }

        // On Home (or Android TV root): require double-back within 2.5s so accidental swipes NEVER exit the app!
        const now = Date.now();
        if (now - lastBackPressAtRef.current < 2500) {
          if (backToastTimerRef.current) {
            window.clearTimeout(backToastTimerRef.current);
          }
          setShowBackExitToast(false);
          CapApp.exitApp();
          return;
        }

        lastBackPressAtRef.current = now;
        setShowBackExitToast(true);
        if (backToastTimerRef.current) {
          window.clearTimeout(backToastTimerRef.current);
        }
        backToastTimerRef.current = window.setTimeout(() => {
          setShowBackExitToast(false);
        }, 2500);
      });

      return () => {
        isListenerActive = false;
        listener.remove();
      };
    };

    const cleanupPromise = setupBackButton();
    return () => {
      isListenerActive = false;
      if (backToastTimerRef.current) {
        window.clearTimeout(backToastTimerRef.current);
      }
      cleanupPromise.then((cleanup) => cleanup && cleanup());
    };
  }, [versionStatus, returnScreenFromLegal]);

  // Web/PWA Android Gesture Back Guard while in a game screen
  useEffect(() => {
    if (Capacitor.isNativePlatform() || typeof window === 'undefined') return;
    if (!isGameScreen(screen)) {
      setShowExitMatchConfirm(false);
      return;
    }

    window.history.pushState({ eraspinGuard: screen }, '');
    const handlePopState = () => {
      if (isGameScreen(screenRef.current)) {
        window.history.pushState({ eraspinGuard: screenRef.current }, '');
        setShowExitMatchConfirm(true);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [screen]);

  // Hard Force-Update Gate: blocks both Mobile and Smart TV if app version < server minSupportedVersion
  if (versionStatus === 'force_update' && versionInfo) {
    return (
      <UpdateRequiredScreen
        versionInfo={versionInfo}
        isTv={screen === 'tv' || isTvEnvironment()}
        checking={checkingVersion}
        onRecheck={recheckVersion}
      />
    );
  }

  // TV mode, direct QR join, 1v1 duel links, and public legal pages bypass the login gate
  const bypassAuthGate =
    screen === 'tv' ||
    screen === 'royal_rumble_player' ||
    screen === 'duel' ||
    screen === 'privacy' ||
    screen === 'terms' ||
    screen === 'delete_account';

  if (screen === 'privacy' || screen === 'terms' || screen === 'delete_account') {
    return (
      <div className="w-full min-h-[100dvh]">
        <PrivacyPolicyScreen
          mode={screen}
          onSwitchMode={(next) => openLegalPage(next)}
          onBack={closeLegalPage}
        />
      </div>
    );
  }

  if (!bypassAuthGate && isLoading) {
    return (
      <div className="w-full min-h-[100dvh] flex flex-col items-center justify-center bg-slate-950 text-slate-300 gap-3">
        <div className="w-14 h-14 rounded-full bg-gradient-to-tr from-pink-500 to-purple-600 flex items-center justify-center shadow-xl glow-pink">
          <Disc3 className="w-7 h-7 text-white animate-spin-slow" />
        </div>
        <span className="text-xs font-bold tracking-widest uppercase text-slate-400">Cargando EraSpin...</span>
      </div>
    );
  }

  if (pendingResetParams || (!bypassAuthGate && !isAuthenticated && !isGuest)) {
    return (
      <div className="w-full min-h-[100dvh]">
        <AuthScreen
          onOpenPrivacyPolicy={() => openLegalPage('privacy', 'home')}
          initialResetParams={pendingResetParams}
          onClearResetParams={() => setPendingResetParams(null)}
        />
      </div>
    );
  }

  const isHubScreen =
    screen === 'home' || screen === 'store' || screen === 'friends' || screen === 'profile' || screen === 'admin';

  return (
    <div className="w-full min-h-[100dvh]">
      {/* Real-time Offline / Reconnecting status pill */}
      <ConnectionBanner isSocketConnected={isSocketConnected} />

      {/* Optional soft update banner (when latestVersion > APP_VERSION >= minSupportedVersion or Play update ready) */}
      {(versionStatus === 'optional_update' || nativeUpdateReady) && versionInfo && !optionalUpdateDismissed && (
        <OptionalUpdateBanner
          versionInfo={versionInfo}
          isTv={screen === 'tv' || isTvEnvironment()}
          nativeDownloading={nativeDownloading}
          nativeDownloadPercent={nativeDownloadPercent}
          nativeUpdateReady={nativeUpdateReady}
          onCompleteDownloadedUpdate={completeDownloadedUpdate}
          onDismiss={() => setOptionalUpdateDismissed(true)}
        />
      )}

      {/* Global Real-Time 1-Tap Match Invite Banner */}
      <MatchInviteBanner
        invite={screen === 'tv' ? null : activeInvite}
        onAccept={handleAcceptInvite}
        onDecline={handleDeclineInvite}
      />

      {/* Global Real-Time Friend Request Floating Banner */}
      {screen !== 'tv' && !activeInvite && incomingFriendAlert && (
        <div className="fixed top-3 left-0 right-0 z-[68] px-3 flex justify-center pointer-events-none">
          <div className="pointer-events-auto w-full max-w-[430px] bg-slate-900/95 backdrop-blur-xl border-2 border-pink-500/60 rounded-2xl p-3.5 shadow-[0_12px_40px_rgba(236,72,153,0.35)]">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-pink-500/20 border border-pink-400/40 flex items-center justify-center shrink-0">
                  <AvatarVisual
                    avatar={incomingFriendAlert.avatar}
                    effect={incomingFriendAlert.avatarEffect}
                    svgSizeClass="w-8 h-8"
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-pink-300">
                    <UserPlus className="w-3 h-3" />
                    Nueva solicitud de amistad
                  </div>
                  <div className="text-sm font-black text-white truncate">
                    {incomingFriendAlert.displayName} quiere agregarte
                  </div>
                  {incomingFriendAlert.friendTag && (
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      {incomingFriendAlert.friendTag}
                    </div>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIncomingFriendAlert(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg"
                aria-label="Cerrar aviso"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <button
                type="button"
                onClick={() => {
                  setIncomingFriendAlert(null);
                  setScreen('friends');
                }}
                className="py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition"
              >
                Ver en Amigos
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fid = incomingFriendAlert.friendshipId;
                  setIncomingFriendAlert(null);
                  if (fid) {
                    try {
                      const res = await authFetch('/api/social/friends/respond', {
                        method: 'POST',
                        body: JSON.stringify({ friendshipId: fid, action: 'accept' }),
                      });
                      if (res.ok) {
                        setIncomingFriendsCount((c) => Math.max(0, c - 1));
                      }
                    } catch {
                      // ignore
                    }
                  } else {
                    setScreen('friends');
                  }
                }}
                className="py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-400 hover:to-cyan-400 text-slate-950 text-xs font-black flex items-center justify-center gap-1.5 shadow-lg active:scale-95 transition"
              >
                <Check className="w-3.5 h-3.5 stroke-[3]" />
                Aceptar ahora
              </button>
            </div>
          </div>
        </div>
      )}

      {screen === 'home' && (
        <HomeScreen
          onSelectPassAndPlay={(mode) => {
            setSelectedPartyMode(mode || 'classic');
            setScreen('pass_and_play');
          }}
          onSelectHostRoom={() => setScreen('royal_rumble_host')}
          onSelectJoinRoom={(code) => {
            if (code) setJoinCode(code);
            else setJoinCode('');
            setAutoJoinInvite(false);
            setScreen('royal_rumble_player');
          }}
          onSelectDailyChallenge={isAuthenticated ? () => setScreen('daily_challenge') : undefined}
          onSelectSoloEndless={() => setScreen('solo_endless')}
          onSelectBlitzQuiz={() => setScreen('blitz_quiz')}
          onSelectDuel={() => {
            setDuelCode('');
            setScreen('duel');
          }}
          onSelectTvMode={() => setScreen('tv')}
          onOpenProfile={() => setScreen('profile')}
        />
      )}

      {screen === 'store' && <StoreScreen />}

      {screen === 'friends' && (
        <FriendsScreen
          socket={socket}
          initialAddFriendTag={pendingAddFriendTag}
          onClearInitialAddFriend={() => {
            setPendingAddFriendTag('');
            try {
              sessionStorage.removeItem('eraspin_pending_add_friend');
            } catch {
              // ignore
            }
          }}
          onIncomingCountChange={setIncomingFriendsCount}
          onCreatePartyRoom={(inviteIds) => {
            setPendingPartyInviteIds(inviteIds && inviteIds.length > 0 ? inviteIds : []);
            setScreen('royal_rumble_host');
          }}
          onJoinFriendRoom={(roomCode) => {
            setJoinCode(roomCode.toUpperCase());
            setAutoJoinInvite(true);
            setScreen('royal_rumble_player');
          }}
        />
      )}

      {screen === 'profile' && (
        <ProfileScreen
          onOpenPrivacyPolicy={() => openLegalPage('privacy', 'profile')}
          onOpenTerms={() => openLegalPage('terms', 'profile')}
        />
      )}

      {screen === 'admin' && user?.isAdmin && <AdminScreen />}

      {screen === 'daily_challenge' && isAuthenticated && (
        <DailyChallengeScreen onBackToHome={() => setScreen('home')} />
      )}

      {screen === 'blitz_quiz' && (
        <BlitzQuizScreen onBackToHome={() => setScreen('home')} />
      )}

      {screen === 'solo_endless' && (
        <SoloEndlessScreen onBackToHome={() => setScreen('home')} />
      )}

      {screen === 'duel' && (
        <DuelScreen
          initialCode={duelCode}
          onBackToHome={() => {
            setDuelCode('');
            setScreen('home');
          }}
        />
      )}

      {screen === 'pass_and_play' && (
        <PassAndPlayScreen
          initialMode={selectedPartyMode}
          onBackToHome={() => setScreen('home')}
        />
      )}

      {screen === 'royal_rumble_host' && (
        <RoyalRumbleHostScreen
          socket={socket}
          initialInviteFriendIds={pendingPartyInviteIds}
          onClearInitialInviteFriends={() => setPendingPartyInviteIds([])}
          onBackToHome={() => {
            setPendingPartyInviteIds([]);
            setScreen('home');
          }}
        />
      )}

      {screen === 'royal_rumble_player' && (
        <RoyalRumblePlayerScreen
          socket={socket}
          initialCode={joinCode}
          autoJoin={autoJoinInvite}
          onBackToHome={() => {
            setAutoJoinInvite(false);
            setScreen('home');
          }}
        />
      )}

      {screen === 'tv' && (
        <TvScreen
          socket={socket}
          onExitTv={() => setScreen('home')}
        />
      )}

      {isHubScreen && (
        <BottomNavBar
          activeTab={screen as HubTab}
          onSelectTab={(tab) => setScreen(tab)}
          incomingRequestsCount={incomingFriendsCount}
          userAvatar={user?.avatar}
          userAvatarEffect={user?.avatarEffect}
          isAdmin={Boolean(user?.isAdmin)}
        />
      )}

      {/* Web-Only Floating Collapsible Ko-fi Support Pill (Hidden during active games & in native apps) */}
      <FloatingSupportButton visible={isHubScreen} />

      {/* Accidental Back-Gesture Protection Modal during Active Matches */}
      {showExitMatchConfirm && (
        <div
          className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          onClick={() => setShowExitMatchConfirm(false)}
        >
          <div
            className="w-full max-w-[380px] bg-slate-900 border border-pink-500/45 rounded-3xl p-5 shadow-2xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-pink-500/20 border border-pink-400/40 flex items-center justify-center text-pink-400 shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">¿Salir de la partida?</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Si vuelves al inicio podrías perder tu progreso actual.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setShowExitMatchConfirm(false)}
                className="py-2.5 rounded-xl bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white font-black text-xs shadow-lg"
              >
                Seguir jugando
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExitMatchConfirm(false);
                  setAutoJoinInvite(false);
                  setDuelCode('');
                  setScreen('home');
                }}
                className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs"
              >
                Salir al Inicio
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Double-Back Toast on Home Screen */}
      {showBackExitToast && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[95] px-4 py-2.5 rounded-full bg-slate-900/95 border border-slate-700 text-slate-100 text-xs font-bold shadow-2xl whitespace-nowrap">
          Toca o desliza atrás otra vez para salir de EraSpin
        </div>
      )}
    </div>
  );
};

export function App() {
  const { socket, isConnected } = useSocket();
  return (
    <AuthProvider socket={socket} isSocketConnected={isConnected}>
      <AppContent socket={socket} isSocketConnected={isConnected} />
    </AuthProvider>
  );
}

export default App;
