import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import type { JwtUser } from '../auth/types/jwt-user';
import { Video } from './video.schema';
import { VideosService } from './videos.service';
import * as oembed from './youtube-oembed.util';
import * as ytid from './youtube-video-id.util';

describe('VideosService', () => {
  let service: VideosService;
  let mockCreate: jest.Mock;
  let mockFind: jest.Mock;
  let mockFindById: jest.Mock;

  const user: JwtUser = {
    userId: new Types.ObjectId().toString(),
    email: 'sharer@example.com',
  };

  beforeEach(async () => {
    mockCreate = jest.fn();
    mockFind = jest.fn();
    mockFindById = jest.fn();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VideosService,
        {
          provide: getModelToken(Video.name),
          useValue: {
            create: mockCreate,
            find: mockFind,
            findById: mockFindById,
          },
        },
      ],
    }).compile();

    service = module.get(VideosService);
  });

  it('share rejects invalid URL', async () => {
    jest.spyOn(ytid, 'extractYoutubeVideoId').mockReturnValue(null);
    await expect(service.share({ url: 'bad' }, user)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('share creates video and returns dto', async () => {
    jest.spyOn(ytid, 'extractYoutubeVideoId').mockReturnValue('dQw4w9WgXcQ');
    jest
      .spyOn(oembed, 'fetchYoutubeOEmbedTitle')
      .mockResolvedValue('Rick Astley');

    const saved = {
      _id: new Types.ObjectId(),
      youtubeVideoId: 'dQw4w9WgXcQ',
      title: 'Rick Astley',
      description: '',
      createdAt: new Date('2020-01-01T00:00:00.000Z'),
    };
    mockCreate.mockResolvedValue(saved);

    const result = await service.share(
      { url: 'https://youtu.be/dQw4w9WgXcQ' },
      user,
    );

    expect(mockCreate).toHaveBeenCalled();
    expect(result.id).toBe(String(saved._id));
    expect(result.youtubeVideoId).toBe('dQw4w9WgXcQ');
    expect(result.title).toBe('Rick Astley');
    expect(result.sharedByEmail).toBe(user.email);
  });

  it('findAll maps populated rows', async () => {
    const oid = new Types.ObjectId();
    mockFind.mockReturnValue({
      sort: jest.fn().mockReturnValue({
        populate: jest.fn().mockReturnValue({
          lean: jest.fn().mockReturnValue({
            exec: jest.fn().mockResolvedValue([
              {
                _id: oid,
                youtubeVideoId: 'abc',
                title: 'Title',
                description: 'desc',
                createdAt: new Date('2020-06-01T12:00:00.000Z'),
                sharedBy: { email: 'owner@example.com' },
              },
            ]),
          }),
        }),
      }),
    });

    const list = await service.findAll();
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(String(oid));
    expect(list[0].sharedByEmail).toBe('owner@example.com');
    expect(list[0].title).toBe('Title');
  });

  it('findOne throws NotFound for invalid id', async () => {
    await expect(service.findOne('not-an-objectid')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('findOne throws when missing', async () => {
    mockFindById.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue(null),
        }),
      }),
    });
    await expect(
      service.findOne(new Types.ObjectId().toString()),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
