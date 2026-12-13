import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { getBackendUrl } from '../config/api';
import { APP_VERSION } from '../config/version';

export function useSocket() {
  const socketRef = useRef<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Automatically resolve backend URL
    const serverUrl = getBackendUrl();

    console.log(`[Socket] Connecting to ${serverUrl}...`);
    const socket = io(serverUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      auth: {
        appVersion: APP_VERSION,
      },
    });

    socketRef.current = socket;

    socket.on('connect', () => {
      console.log(`[Socket] Connected with ID: ${socket.id}`);
      setIsConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('[Socket] Disconnected');
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.warn('[Socket] Connection error:', err.message);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return {
    socket: socketRef.current,
    isConnected,
  };
}
