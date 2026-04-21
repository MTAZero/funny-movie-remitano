/* eslint-disable @typescript-eslint/unbound-method -- NestFactory is fully replaced by jest.mock */
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './app-bootstrap';
import * as Main from './main';

jest.mock('@nestjs/core', () => ({
  NestFactory: {
    create: jest.fn(),
  },
}));

jest.mock('./app-bootstrap', () => ({
  configureApp: jest.fn(),
}));

describe('isUnderTestEnvironment', () => {
  it('returns true when NODE_ENV is test', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'test';
    expect(Main.isUnderTestEnvironment()).toBe(true);
    process.env.NODE_ENV = prev;
  });

  it('returns false when NODE_ENV is not test', () => {
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'production';
    expect(Main.isUnderTestEnvironment()).toBe(false);
    process.env.NODE_ENV = prev;
  });
});

describe('runBootstrapUnlessTesting', () => {
  it('invokes bootstrap when not in test environment', () => {
    const spy = jest
      .spyOn(Main, 'bootstrap')
      .mockImplementation(() => Promise.resolve());
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'development';

    Main.runBootstrapUnlessTesting();

    expect(spy).toHaveBeenCalledTimes(1);
    process.env.NODE_ENV = prev;
    spy.mockRestore();
  });

  it('does not invoke bootstrap in test environment', () => {
    const spy = jest
      .spyOn(Main, 'bootstrap')
      .mockImplementation(() => Promise.resolve());
    const prev = process.env.NODE_ENV;
    process.env.NODE_ENV = 'test';

    Main.runBootstrapUnlessTesting();

    expect(spy).not.toHaveBeenCalled();
    process.env.NODE_ENV = prev;
    spy.mockRestore();
  });
});

describe('bootstrap', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (configureApp as jest.Mock).mockImplementation(() => undefined);
  });

  it('creates the app and listens on port 3000 by default', async () => {
    const listen = jest.fn().mockResolvedValue(undefined);
    (NestFactory.create as jest.Mock).mockResolvedValue({
      listen,
    });

    await Main.bootstrap();

    expect(NestFactory.create as jest.Mock).toHaveBeenCalledWith(AppModule);
    expect(configureApp).toHaveBeenCalled();
    expect(listen).toHaveBeenCalledWith(3000);
  });

  it('uses PORT from the environment when set', async () => {
    const previous = process.env.PORT;
    process.env.PORT = '4000';
    const listen = jest.fn().mockResolvedValue(undefined);
    (NestFactory.create as jest.Mock).mockResolvedValue({
      listen,
    });

    await Main.bootstrap();

    expect(listen).toHaveBeenCalledWith(4000);
    process.env.PORT = previous;
  });
});
