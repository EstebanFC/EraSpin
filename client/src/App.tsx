import React, { useState, useEffect, useCallback } from 'react';
import { Disc3 } from 'lucide-react';
import { HomeScreen } from './pages/HomeScreen';
import { PassAndPlayScreen } from './pages/PassAndPlayScreen';
import { RoyalRumbleHostScreen } from './pages/RoyalRumbleHostScreen';
import { RoyalRumblePlayerScreen } from './pages/RoyalRumblePlayerScreen';
import { TvScreen } from './pages/TvScreen';
import { AuthScreen, InitialResetParams } from './pages/AuthScreen';
import { FriendsScreen } from './pages/FriendsScreen';
import { ProfileScreen } from './pages/ProfileScreen';
import { DailyChallengeScreen } from './pages/DailyChallengeScreen';
import { SoloEndlessScreen } from './pages/SoloEndlessScreen';
import { DuelScreen } from './pages/DuelScreen';
import { PrivacyPolicyScreen, LegalPageMode } from './pages/PrivacyPolicyScreen';
import { BottomNavBar, HubTab } from './components/BottomNavBar';
import { MatchInviteBanner } from './components/MatchInviteBanner';
import { UpdateRequiredScreen, OptionalUpdateBanner } from './components/UpdateRequiredScreen';
import { ConnectionBanner } from './components/ConnectionBanner';
import { AuthProvider, useAuth } from './context/AuthContext';
import { useSocket } from './hooks/useSocket';
import { useAppVersion } from './hooks/useAppVersion';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { PartyGameMode, MatchInvite } from './types';
import { Socket } from 'socket.io-client';

type AppScreen =
  | 'home'
  | 'friends'
  | 'profile'
  | 'daily_challenge'
  | 'solo_endless'
  | 'duel'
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
  const { status: versionStatus, versionInfo, checking: checkingVersion, recheck: recheckVersion } = useAppVersion(socket);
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
  const [autoJoinInvite, setAutoJoinInvite] = useState<boolean>(false);
  const [selectedPartyMode, setSelectedPartyMode] = useState<PartyGameMode>('classic');
  const [activeInvite, setActiveInvite] = useState<MatchInvite | null>(null);
  const [incomingFriendsCount, setIncomingFriendsCount] = useState<number>(0);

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
    }
  }, []);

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

  // Listen to real-time match invites & friend requests on Socket.io
  useEffect(() => {
    if (!socket || !isAuthenticated) return;

    const onInviteReceived = (invite: MatchInvite) => {
      setActiveInvite(invite);
    };

    const onFriendRequestReceived = () => {
      setIncomingFriendsCount((prev) => prev + 1);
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

  // Hardware Back Button Navigation (Android TV remote back button & Mobile back button)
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

        setScreen((currentScreen) => {
          if (currentScreen === 'tv') {
            if (isTvEnvironment()) {
              return 'tv';
            }
            return 'home';
          }

          if (currentScreen !== 'home') {
            return 'home';
          }

          CapApp.exitApp();
          return currentScreen;
        });
      });

      return () => {
        isListenerActive = false;
        listener.remove();
      };
    };

    const cleanupPromise = setupBackButton();
    return () => {
      isListenerActive = false;
      cleanupPromise.then((cleanup) => cleanup && cleanup());
    };
  }, [versionStatus]);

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

  const isHubScreen = screen === 'home' || screen === 'friends' || screen === 'profile';

  return (
    <div className="w-full min-h-[100dvh]">
      {/* Real-time Offline / Reconnecting status pill */}
      <ConnectionBanner isSocketConnected={isSocketConnected} />

      {/* Optional soft update banner (when latestVersion > APP_VERSION >= minSupportedVersion) */}
      {versionStatus === 'optional_update' && versionInfo && !optionalUpdateDismissed && (
        <OptionalUpdateBanner
          versionInfo={versionInfo}
          isTv={screen === 'tv' || isTvEnvironment()}
          onDismiss={() => setOptionalUpdateDismissed(true)}
        />
      )}

      {/* Global Real-Time 1-Tap Match Invite Banner */}
      <MatchInviteBanner
        invite={screen === 'tv' ? null : activeInvite}
        onAccept={handleAcceptInvite}
        onDecline={handleDeclineInvite}
      />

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
          onSelectDuel={() => {
            setDuelCode('');
            setScreen('duel');
          }}
          onSelectTvMode={() => setScreen('tv')}
          onOpenProfile={() => setScreen('profile')}
        />
      )}

      {screen === 'friends' && (
        <FriendsScreen
          socket={socket}
          onIncomingCountChange={setIncomingFriendsCount}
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

      {screen === 'daily_challenge' && isAuthenticated && (
        <DailyChallengeScreen onBackToHome={() => setScreen('home')} />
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
          onBackToHome={() => setScreen('home')}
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
        />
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
