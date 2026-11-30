import React, { useState, useEffect } from 'react';
import { HomeScreen } from './pages/HomeScreen';
import { PassAndPlayScreen } from './pages/PassAndPlayScreen';
import { RoyalRumbleHostScreen } from './pages/RoyalRumbleHostScreen';
import { RoyalRumblePlayerScreen } from './pages/RoyalRumblePlayerScreen';
import { useSocket } from './hooks/useSocket';

type AppScreen = 'home' | 'pass_and_play' | 'royal_rumble_host' | 'royal_rumble_player';

export function App() {
  const [screen, setScreen] = useState<AppScreen>('home');
  const [joinCode, setJoinCode] = useState<string>('');
  const { socket, isConnected } = useSocket();

  // Check URL query parameters on load for QR-code direct joins (?join=A4X9)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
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
    </div>
  );
}

export default App;
