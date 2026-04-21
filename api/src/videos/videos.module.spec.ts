import { BullModule } from '@nestjs/bullmq';
import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import Redis from 'ioredis';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { RedisMemoryServer } from 'redis-memory-server';
import type { Model } from 'mongoose';
import type { VideoDocument } from './video.schema';
import { Video } from './video.schema';
import { VideosModule } from './videos.module';

describe('VideosModule', () => {
  let mongo: MongoMemoryServer;
  let redis: RedisMemoryServer;
  let previousJwtSecret: string | undefined;
  let previousRedisUrl: string | undefined;

  beforeAll(async () => {
    previousJwtSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET =
      previousJwtSecret ?? 'test-jwt-secret-32-chars-minimum!!';
    previousRedisUrl = process.env.REDIS_URL;
    redis = new RedisMemoryServer();
    const host = await redis.getHost();
    const port = await redis.getPort();
    process.env.REDIS_URL = `redis://${host}:${port}`;
    mongo = await MongoMemoryServer.create();
  }, 120_000);

  afterAll(async () => {
    process.env.JWT_SECRET = previousJwtSecret;
    process.env.REDIS_URL = previousRedisUrl;
    await redis.stop();
    await mongo.stop();
  });

  it('registers the Video model', async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRoot(mongo.getUri()),
        BullModule.forRoot({
          connection: new Redis(process.env.REDIS_URL!, {
            maxRetriesPerRequest: null,
          }),
        }),
        VideosModule,
      ],
    }).compile();

    const videoModel = moduleRef.get<Model<VideoDocument>>(
      getModelToken(Video.name),
    );
    expect(videoModel).toBeDefined();

    await moduleRef.close();
  }, 30_000);
});
