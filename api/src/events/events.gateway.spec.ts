import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'socket.io';
import type { Socket } from 'socket.io';
import { EventsGateway } from './events.gateway';

describe('EventsGateway', () => {
  let gateway: EventsGateway;
  let jwtVerify: jest.Mock;

  beforeEach(async () => {
    jwtVerify = jest.fn();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsGateway,
        {
          provide: JwtService,
          useValue: {
            verifyAsync: jwtVerify,
          },
        },
      ],
    }).compile();

    gateway = module.get(EventsGateway);
  });

  function mockSocket(
    overrides: Partial<{
      auth: Record<string, unknown>;
      query: Record<string, string | string[] | undefined>;
      headers: Record<string, unknown>;
    }> = {},
  ): { client: Socket; join: jest.Mock; disconnect: jest.Mock } {
    const disconnect = jest.fn();
    const join = jest.fn().mockResolvedValue(undefined);
    const client = {
      handshake: {
        auth: overrides.auth ?? {},
        query: overrides.query ?? {},
        headers: overrides.headers ?? {},
      },
      disconnect,
      join,
      data: {},
    } as unknown as Socket;
    return { client, join, disconnect };
  }

  it('joins authenticated room when token in auth', async () => {
    jwtVerify.mockResolvedValue({ sub: 'u1', email: 'a@b.com' });
    const { client, join } = mockSocket({ auth: { token: 'tok' } });

    await gateway.handleConnection(client);

    expect(jwtVerify).toHaveBeenCalledWith('tok');
    expect(join).toHaveBeenCalledWith('authenticated');
  });

  it('disconnects when token missing', async () => {
    const { client, disconnect } = mockSocket();

    await gateway.handleConnection(client);

    expect(disconnect).toHaveBeenCalled();
    expect(jwtVerify).not.toHaveBeenCalled();
  });

  it('accepts Bearer token from header', async () => {
    jwtVerify.mockResolvedValue({ sub: 'u1', email: 'a@b.com' });
    const { client, join } = mockSocket({
      headers: { authorization: 'Bearer header-token' },
    });

    await gateway.handleConnection(client);

    expect(jwtVerify).toHaveBeenCalledWith('header-token');
    expect(join).toHaveBeenCalledWith('authenticated');
  });

  it('disconnects when JWT verification fails', async () => {
    jwtVerify.mockRejectedValue(new Error('invalid'));
    const { client, disconnect } = mockSocket({ auth: { token: 'bad' } });

    await gateway.handleConnection(client);

    expect(disconnect).toHaveBeenCalled();
  });

  it('accepts token from query string', async () => {
    jwtVerify.mockResolvedValue({ sub: 'u1', email: 'q@b.com' });
    const { client, join } = mockSocket({
      query: { token: 'query-token' },
    });

    await gateway.handleConnection(client);

    expect(jwtVerify).toHaveBeenCalledWith('query-token');
    expect(join).toHaveBeenCalledWith('authenticated');
  });

  it('accepts first token when query token is an array', async () => {
    jwtVerify.mockResolvedValue({ sub: 'u1', email: 'a@b.com' });
    const { client, join } = mockSocket({
      query: { token: ['array-token'] },
    });

    await gateway.handleConnection(client);

    expect(jwtVerify).toHaveBeenCalledWith('array-token');
    expect(join).toHaveBeenCalledWith('authenticated');
  });

  it('emitVideoShared emits to authenticated room', () => {
    const emit = jest.fn();
    const to = jest.fn().mockReturnValue({ emit });
    gateway.server = { to } as unknown as Server;

    gateway.emitVideoShared({
      videoId: 'vid1',
      title: 'Hello',
      sharedByEmail: 'u@example.com',
    });

    expect(to).toHaveBeenCalledWith('authenticated');
    expect(emit).toHaveBeenCalledWith('video.shared', {
      videoId: 'vid1',
      title: 'Hello',
      sharedByEmail: 'u@example.com',
    });
  });
});
