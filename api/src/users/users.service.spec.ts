import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken, MongooseModule } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import type { UserDocument } from './user.schema';
import { User } from './user.schema';
import { UsersModule } from './users.module';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let mongo: MongoMemoryServer;
  let moduleRef: TestingModule;
  let service: UsersService;

  beforeAll(async () => {
    mongo = await MongoMemoryServer.create();
    moduleRef = await Test.createTestingModule({
      imports: [MongooseModule.forRoot(mongo.getUri()), UsersModule],
    }).compile();
    service = moduleRef.get(UsersService);
  }, 120_000);

  beforeEach(async () => {
    const model = moduleRef.get<Model<UserDocument>>(getModelToken(User.name));
    await model.deleteMany({});
  });

  afterAll(async () => {
    await moduleRef.close();
    await mongo.stop();
  });

  it('findByEmail returns null when missing', async () => {
    await expect(
      service.findByEmail('missing@example.com'),
    ).resolves.toBeNull();
  });

  it('create normalizes email and findByEmail finds the user', async () => {
    const doc = await service.create(' MixedCase@Example.com ', 'hash');
    expect(doc.email).toBe('mixedcase@example.com');

    const found = await service.findByEmail('mixedcase@example.com');
    expect(found?.email).toBe('mixedcase@example.com');
    expect(found?.passwordHash).toBe('hash');
  });
});
