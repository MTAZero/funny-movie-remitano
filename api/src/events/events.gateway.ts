import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import type { JwtPayload } from '../auth/strategies/jwt.strategy';

export interface VideoSharedPayload {
  videoId: string;
  title: string;
  sharedByEmail: string;
}

@WebSocketGateway({
  namespace: '/events',
  cors: { origin: true },
})
export class EventsGateway implements OnGatewayConnection {
  private readonly logger = new Logger(EventsGateway.name);

  @WebSocketServer()
  server!: Server;

  constructor(private readonly jwtService: JwtService) {}

  async handleConnection(client: Socket): Promise<void> {
    const token = this.extractToken(client);
    if (!token) {
      this.logger.debug('Socket connection rejected: missing token');
      client.disconnect();
      return;
    }
    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      const data = client.data as { userId?: string; email?: string };
      data.userId = payload.sub;
      data.email = payload.email;
      await client.join('authenticated');
    } catch {
      this.logger.debug('Socket connection rejected: invalid token');
      client.disconnect();
    }
  }

  emitVideoShared(payload: VideoSharedPayload): void {
    this.server.to('authenticated').emit('video.shared', payload);
  }

  private extractToken(client: Socket): string | undefined {
    const auth = client.handshake.auth as { token?: unknown } | undefined;
    if (auth && typeof auth.token === 'string' && auth.token.length > 0) {
      return auth.token;
    }
    const q = client.handshake.query?.token;
    if (typeof q === 'string' && q.length > 0) {
      return q;
    }
    if (Array.isArray(q) && typeof q[0] === 'string' && q[0].length > 0) {
      return q[0];
    }
    const raw = client.handshake.headers?.authorization;
    if (typeof raw === 'string' && raw.startsWith('Bearer ')) {
      return raw.slice(7).trim();
    }
    return undefined;
  }
}
