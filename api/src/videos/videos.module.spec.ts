import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import type { Model } from 'mongoose';
import type { VideoDocument } from './video.schema';
import { Video } from './video.schema';
import { VideosModule } from './videos.module';

describe('VideosModule', () => {
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
  }, 120_000);

  afterAll(async () => {
    await mongo.stop();
  });

  it('registers the Video model', async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [MongooseModule.forRoot(mongo.getUri()), VideosModule],
    }).compile();

    const videoModel = moduleRef.get<Model<VideoDocument>>(
      getModelToken(Video.name),
    );
    expect(videoModel).toBeDefined();

    await moduleRef.close();
  }, 30_000);
});
