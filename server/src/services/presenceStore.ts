import { Server } from 'socket.io';

export type PresenceStatus = 'online' | 'in_game' | 'offline';

interface UserPresenceEntry {
  socketIds: Set<string>;
  status: 'online' | 'in_game';
  roomCode?: string;
}

class PresenceStore {
  private users = new Map<number, UserPresenceEntry>();
  private socketToUser = new Map<string, number>();
  private io: Server | null = null;

  setIO(io: Server) {
    this.io = io;
  }

  getIO(): Server | null {
    return this.io;
  }

  registerSocket(userId: number, socketId: string): boolean {
    const existing = this.users.get(userId);
    const wasOffline = !existing || existing.socketIds.size === 0;
    if (existing) {
      existing.socketIds.add(socketId);
    } else {
      this.users.set(userId, { socketIds: new Set([socketId]), status: 'online' });
    }
    this.socketToUser.set(socketId, userId);
    return wasOffline;
  }

  unregisterSocket(socketId: string): { userId: number; wentOffline: boolean } | null {
    const userId = this.socketToUser.get(socketId);
    if (!userId) return null;
    this.socketToUser.delete(socketId);

    const entry = this.users.get(userId);
    if (!entry) return { userId, wentOffline: true };
    entry.socketIds.delete(socketId);
    if (entry.socketIds.size === 0) {
      this.users.delete(userId);
      return { userId, wentOffline: true };
    }
    return { userId, wentOffline: false };
  }

  getUserIdBySocket(socketId: string): number | undefined {
    return this.socketToUser.get(socketId);
  }

  setUserGameStatus(userId: number, status: 'online' | 'in_game', roomCode?: string) {
    const entry = this.users.get(userId);
    if (entry) {
      entry.status = status;
      entry.roomCode = status === 'in_game' ? roomCode : undefined;
    }
  }

  getPresence(userId: number): { status: PresenceStatus; roomCode?: string } {
    const entry = this.users.get(userId);
    if (!entry || entry.socketIds.size === 0) {
      return { status: 'offline' };
    }
    return { status: entry.status, roomCode: entry.roomCode };
  }

  emitToUser(userId: number, event: string, payload: any) {
    if (!this.io) return;
    this.io.to(`user_${userId}`).emit(event, payload);
  }
}

export const presenceStore = new PresenceStore();
