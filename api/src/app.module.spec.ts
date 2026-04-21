import { Test, TestingModule } from '@nestjs/testing';
import { MongoMemoryServer } from 'mongodb-memory-server';

describe('AppModule', () => {
  let mongo: MongoMemoryServer;
  let previousMongoUri: string | undefined;

  beforeAll(async () => {
    previousMongoUri = process.env.MONGODB_URI;
    mongo = await MongoMemoryServer.create();
    process.env.MONGODB_URI = mongo.getUri();
  }, 120_000);

  afterAll(async () => {
    await mongo.stop();
    process.env.MONGODB_URI = previousMongoUri;
  });

  it('compiles and connects to MongoDB', async () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { AppModule } = require('./app.module') as {
      AppModule: (typeof import('./app.module'))['AppModule'];
    };
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    await moduleRef.init();
    await moduleRef.close();
  }, 60_000);
});
