import React, { useState, useEffect } from 'react';
import { HomeScreen } from './pages/HomeScreen';
import { PassAndPlayScreen } from './pages/PassAndPlayScreen';
import { RoyalRumbleHostScreen } from './pages/RoyalRumbleHostScreen';
import { RoyalRumblePlayerScreen } from './pages/RoyalRumblePlayerScreen';
import { TvScreen } from './pages/TvScreen';
import { useSocket } from './hooks/useSocket';
import { Capacitor } from '@capacitor/core';
import { App as CapApp } from '@capacitor/app';
import { PartyGameMode } from './types';

type AppScreen = 'home' | 'pass_and_play' | 'royal_rumble_host' | 'royal_rumble_player' | 'tv';

function isTvEnvironment(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent.toLowerCase();
  const isTvUA = ua.includes('tv') || ua.includes('aft') || ua.includes('leanback') || ua.includes('googletv') || ua.includes('boxee');
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const isTvUrl = path === '/tv' || params.has('tv') || params.get('mode') === 'tv';
  
  // If native app on a large screen without touch, it's an Android TV / Fire TV
  const isLargeNoTouch = !('ontouchstart' in window) && window.innerWidth >= 960;
  
  return isTvUA || isTvUrl || isLargeNoTouch;
}

export function App() {
  const [screen, setScreen] = useState<AppScreen>(() => {
    if (isTvEnvironment()) {
      return 'tv';
    }
    return 'home';
  });
  const [joinCode, setJoinCode] = useState<string>('');
  const [selectedPartyMode, setSelectedPartyMode] = useState<PartyGameMode>('classic');
  const { socket } = useSocket();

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
      setScreen('royal_rumble_player');
    }
  }, []);

  // Hardware Back Button Navigation (Android TV remote back button & Mobile back button)
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    let isListenerActive = true;

    const setupBackButton = async () => {
      const listener = await CapApp.addListener('backButton', () => {
        if (!isListenerActive) return;

        setScreen((currentScreen) => {
          // If on TV screen:
          if (currentScreen === 'tv') {
            // On a genuine TV, prevent accidentally dropping into the mobile layout
            if (isTvEnvironment()) {
              return 'tv';
            }
            // On mobile phone that tapped "Modo TV", go back to home screen
            return 'home';
          }

          // If inside a game mode (Pass & Play, Rumble Player, Rumble Host), return to home safely!
          if (currentScreen !== 'home') {
            return 'home';
          }

          // If already on home screen on mobile, exit the application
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
  }, []);

  return (
    <div className="w-full min-h-[100dvh]">
      {screen === 'home' && (
        <HomeScreen
          onSelectPassAndPlay={(mode) => {
            setSelectedPartyMode(mode || 'classic');
            setScreen('pass_and_play');
          }}
          onSelectHostRoom={() => setScreen('royal_rumble_host')}
          onSelectJoinRoom={(code) => {
            if (code) setJoinCode(code);
            setScreen('royal_rumble_player');
          }}
          onSelectTvMode={() => setScreen('tv')}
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
          onBackToHome={() => setScreen('home')}
        />
      )}

      {screen === 'tv' && (
        <TvScreen
          socket={socket}
          onExitTv={() => setScreen('home')}
        />
      )}
    </div>
  );
}

export default App;
