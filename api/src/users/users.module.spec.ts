import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import type { Model } from 'mongoose';
import type { UserDocument } from './user.schema';
import { User } from './user.schema';
import { UsersModule } from './users.module';

describe('UsersModule', () => {
  let mongo: MongoMemoryServer;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
  }, 120_000);

  afterAll(async () => {
    await mongo.stop();
  });

  it('registers the User model', async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [MongooseModule.forRoot(mongo.getUri()), UsersModule],
    }).compile();

    const userModel = moduleRef.get<Model<UserDocument>>(
      getModelToken(User.name),
    );
    expect(userModel).toBeDefined();

    await moduleRef.close();
  }, 30_000);
});
