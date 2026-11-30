import React, { useState, useEffect } from 'react';
import { HomeScreen } from './pages/HomeScreen';
import { PassAndPlayScreen } from './pages/PassAndPlayScreen';
import { RoyalRumbleHostScreen } from './pages/RoyalRumbleHostScreen';
import { RoyalRumblePlayerScreen } from './pages/RoyalRumblePlayerScreen';
import { TvScreen } from './pages/TvScreen';
import { useSocket } from './hooks/useSocket';
import { Capacitor } from '@capacitor/core';

type AppScreen = 'home' | 'pass_and_play' | 'royal_rumble_host' | 'royal_rumble_player' | 'tv';

export function App() {
  const [screen, setScreen] = useState<AppScreen>(() => {
    // If running in Android TV APK, directly launch TV screen
    if (Capacitor.isNativePlatform()) {
      return 'tv';
    }
    if (typeof window !== 'undefined') {
      const path = window.location.pathname.toLowerCase();
      const params = new URLSearchParams(window.location.search);
      if (path === '/tv' || params.has('tv') || params.get('mode') === 'tv') {
        return 'tv';
      }
    }
    return 'home';
  });
  const [joinCode, setJoinCode] = useState<string>('');
  const { socket, isConnected } = useSocket();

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

  return (
    <div className="w-full h-full">
      {screen === 'home' && (
        <HomeScreen
          onSelectPassAndPlay={() => setScreen('pass_and_play')}
          onSelectHostRoom={() => setScreen('royal_rumble_host')}
          onSelectJoinRoom={(code) => {
            if (code) setJoinCode(code);
            setScreen('royal_rumble_player');
          }}
          onSelectTvMode={() => setScreen('tv')}
        />
      )}

      {screen === 'pass_and_play' && (
        <PassAndPlayScreen onBackToHome={() => setScreen('home')} />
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
