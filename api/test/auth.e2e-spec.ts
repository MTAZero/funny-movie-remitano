import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { App } from 'supertest/types';

interface AuthLoginBody {
  access_token: string;
  user: { id: string; email: string };
}

interface MeBody {
  id: string;
  email: string;
}

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let mongo: MongoMemoryServer;
  let previousMongoUri: string | undefined;
  let previousJwtSecret: string | undefined;

  beforeAll(async () => {
    previousMongoUri = process.env.MONGODB_URI;
    previousJwtSecret = process.env.JWT_SECRET;
    mongo = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongo.getUri();
    process.env.JWT_SECRET = 'e2e-jwt-secret-must-be-at-least-32-chars-long!!';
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

  it('register, login, and GET /auth/me', async () => {
    const email = 'e2e-user@example.com';
    const password = 'e2e-password-ok';

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password })
      .expect(201)
      .expect((res) => {
        const body = res.body as AuthLoginBody;
        expect(body.access_token).toBeDefined();
        expect(body.user.email).toBe(email);
      });

    const loginRes = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email, password })
      .expect(200);

    const token = (loginRes.body as AuthLoginBody).access_token;

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200)
      .expect((res) => {
        const body = res.body as MeBody;
        expect(body.email).toBe(email);
        expect(body.id).toBeDefined();
      });
  });

  it('rejects duplicate register', async () => {
    const email = 'dup@example.com';
    const password = 'dup-password-1';
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password })
      .expect(201);
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email, password })
      .expect(409);
  });
});
