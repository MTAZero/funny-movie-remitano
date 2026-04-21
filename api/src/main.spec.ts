/* eslint-disable @typescript-eslint/unbound-method -- NestFactory is fully replaced by jest.mock */
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { bootstrap } from './main';

jest.mock('@nestjs/core', () => ({
  NestFactory: {
    create: jest.fn(),
  },
}));

describe('bootstrap', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('creates the app and listens on port 3000 by default', async () => {
    const listen = jest.fn().mockResolvedValue(undefined);
    (NestFactory.create as jest.Mock).mockResolvedValue({
      listen,
      useGlobalPipes: jest.fn().mockReturnThis(),
    });

    await bootstrap();

    expect(NestFactory.create as jest.Mock).toHaveBeenCalledWith(AppModule);
    expect(listen).toHaveBeenCalledWith(3000);
  });

  it('uses PORT from the environment when set', async () => {
    const previous = process.env.PORT;
    process.env.PORT = '4000';
    const listen = jest.fn().mockResolvedValue(undefined);
    (NestFactory.create as jest.Mock).mockResolvedValue({
      listen,
      useGlobalPipes: jest.fn().mockReturnThis(),
    });

    await bootstrap();

    expect(listen).toHaveBeenCalledWith(4000);
    process.env.PORT = previous;
  });
});
