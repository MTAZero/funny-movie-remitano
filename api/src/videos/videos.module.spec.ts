import { ConfigModule } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import type { Model } from 'mongoose';
import type { VideoDocument } from './video.schema';
import { Video } from './video.schema';
import { VideosModule } from './videos.module';

describe('VideosModule', () => {
  let mongo: MongoMemoryServer;
  let previousJwtSecret: string | undefined;

  beforeAll(async () => {
    previousJwtSecret = process.env.JWT_SECRET;
    process.env.JWT_SECRET =
      previousJwtSecret ?? 'test-jwt-secret-32-chars-minimum!!';
    mongo = await MongoMemoryServer.create();
  }, 120_000);

  afterAll(async () => {
    process.env.JWT_SECRET = previousJwtSecret;
    await mongo.stop();
  });

  it('registers the Video model', async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({ isGlobal: true }),
        MongooseModule.forRoot(mongo.getUri()),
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
