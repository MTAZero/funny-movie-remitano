import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { configureApp } from './app-bootstrap';

jest.mock('@nestjs/platform-socket.io', () => ({
  IoAdapter: jest.fn().mockImplementation(() => ({})),
}));

describe('configureApp', () => {
  it('enables shutdown hooks, Socket.io adapter, and global ValidationPipe', () => {
    const enableShutdownHooks = jest.fn();
    const useWebSocketAdapter = jest.fn();
    const useGlobalPipes = jest.fn();
    const app = {
      enableShutdownHooks,
      useWebSocketAdapter,
      useGlobalPipes,
    } as unknown as INestApplication;

    configureApp(app);

    expect(enableShutdownHooks).toHaveBeenCalledTimes(1);
    expect(useWebSocketAdapter).toHaveBeenCalledTimes(1);
    expect(IoAdapter).toHaveBeenCalledWith(app);
    expect(useGlobalPipes).toHaveBeenCalledWith(expect.any(ValidationPipe));
  });
});
