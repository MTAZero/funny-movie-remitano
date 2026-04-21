import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { App } from 'supertest/types';
import { configureApp } from '../src/app-bootstrap';
import { closeE2eApp } from './e2e-close-app';

interface AuthBody {
  access_token: string;
  user: { id: string; email: string };
}

describe('Videos (e2e)', () => {
  let app: INestApplication<App>;
  let mongo: MongoMemoryServer;
  let previousMongoUri: string | undefined;
  let previousJwtSecret: string | undefined;
  const originalFetch = global.fetch;

  beforeAll(async () => {
    previousMongoUri = process.env.MONGODB_URI;
    previousJwtSecret = process.env.JWT_SECRET;
    mongo = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongo.getUri();
    process.env.JWT_SECRET = 'videos-e2e-jwt-secret-at-least-32-characters!!';
  }, 120_000);

  afterAll(async () => {
    await mongo.stop();
    process.env.MONGODB_URI = previousMongoUri;
    process.env.JWT_SECRET = previousJwtSecret;
  });

  beforeEach(async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ title: 'E2E Video Title' }),
    });
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { AppModule } = require('../src/app.module') as {
      AppModule: (typeof import('../src/app.module'))['AppModule'];
    };
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    global.fetch = originalFetch;
    await closeE2eApp(app);
  });

  it('POST share then GET list contains new video', async () => {
    const email = 'video-user@example.com';
    const password = 'video-user-password-1';

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password })
      .expect(201);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    const token = (login.body as AuthBody).access_token;

    const share = await request(app.getHttpServer())
      .post('/videos')
      .set('Authorization', `Bearer ${token}`)
      .send({ url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' })
      .expect(201);

    expect((share.body as { title: string }).title).toBe('Processing…');
    expect((share.body as { youtubeVideoId: string }).youtubeVideoId).toBe(
      'dQw4w9WgXcQ',
    );

    const id = (share.body as { id: string }).id;

    let resolvedTitle = '';
    for (let i = 0; i < 80; i++) {
      const one = await request(app.getHttpServer()).get(`/videos/${id}`);
      resolvedTitle = (one.body as { title: string }).title;
      if (resolvedTitle === 'E2E Video Title') {
        break;
      }
      await new Promise((r) => setTimeout(r, 50));
    }
    expect(resolvedTitle).toBe('E2E Video Title');

    const list = await request(app.getHttpServer()).get('/videos').expect(200);

    const items = list.body as Array<{ id: string; sharedByEmail: string }>;
    expect(Array.isArray(items)).toBe(true);
    expect(items.length).toBeGreaterThanOrEqual(1);
    expect(items[0].sharedByEmail).toBe(email);

    const one = await request(app.getHttpServer())
      .get(`/videos/${id}`)
      .expect(200);
    expect((one.body as { id: string }).id).toBe(id);
    expect((one.body as { title: string }).title).toBe('E2E Video Title');
  });
});
