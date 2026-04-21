import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { App } from 'supertest/types';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let mongo: MongoMemoryServer;
  let previousMongoUri: string | undefined;
  let previousJwtSecret: string | undefined;

  beforeAll(async () => {
    previousMongoUri = process.env.MONGODB_URI;
    previousJwtSecret = process.env.JWT_SECRET;
    mongo = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongo.getUri();
    process.env.JWT_SECRET =
      'app-e2e-jwt-secret-must-be-at-least-32-chars-long!!';
  }, 120_000);

  afterAll(async () => {
    await mongo.stop();
    process.env.MONGODB_URI = previousMongoUri;
    process.env.JWT_SECRET = previousJwtSecret;
  });

  beforeEach(async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { AppModule } = require('../src/app.module') as {
      AppModule: (typeof import('../src/app.module'))['AppModule'];
    };
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });
});
