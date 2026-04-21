import { useEffect } from 'react';
import { io, type Socket } from 'socket.io-client';
import { getApiBaseUrl } from '../config';
import type { AuthUser } from '../auth/AuthContext';

interface VideoSharedPayload {
  videoId: string;
  title: string;
  sharedByEmail: string;
}

export function useVideoSocket(
  token: string | null,
  user: AuthUser | null,
  onShared: (message: string) => void,
): void {
  useEffect(() => {
    if (!token || !user) {
      return;
    }

    const base = getApiBaseUrl();
    const url = base === '' ? '/events' : `${base}/events`;
    const socket: Socket = io(url, {
      auth: { token },
      transports: ['websocket', 'polling'],
    });

    const handler = (payload: VideoSharedPayload) => {
      const msg = `${payload.sharedByEmail} shared: ${payload.title}`;
      onShared(msg);
    };

    socket.on('video.shared', handler);

    return () => {
      socket.off('video.shared', handler);
      socket.disconnect();
    };
  }, [token, user, onShared]);
}
