import { getQueueToken } from '@nestjs/bullmq';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import type { JwtUser } from '../auth/types/jwt-user';
import { VIDEO_ENRICHMENT_QUEUE, VIDEO_TITLE_PENDING } from './video.constants';
import { Video } from './video.schema';
import { VideosService } from './videos.service';
import * as ytid from './youtube-video-id.util';

describe('VideosService', () => {
  let service: VideosService;
  let mockCreate: jest.Mock;
  let mockFind: jest.Mock;
  let mockFindById: jest.Mock;
  let mockQueueAdd: jest.Mock;

  const user: JwtUser = {
    userId: new Types.ObjectId().toString(),
    email: 'sharer@example.com',
  };

  beforeEach(async () => {
    mockCreate = jest.fn();
    mockFind = jest.fn();
    mockFindById = jest.fn();
    mockQueueAdd = jest.fn().mockResolvedValue(undefined);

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
        {
          provide: getQueueToken(VIDEO_ENRICHMENT_QUEUE),
          useValue: { add: mockQueueAdd },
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

  it('share creates video, enqueues enrichment, returns pending title', async () => {
    jest.spyOn(ytid, 'extractYoutubeVideoId').mockReturnValue('dQw4w9WgXcQ');

    const saved = {
      _id: new Types.ObjectId(),
      youtubeVideoId: 'dQw4w9WgXcQ',
      title: VIDEO_TITLE_PENDING,
      description: '',
      createdAt: new Date('2020-01-01T00:00:00.000Z'),
    };
    mockCreate.mockResolvedValue(saved);

    const result = await service.share(
      { url: 'https://youtu.be/dQw4w9WgXcQ' },
      user,
    );

    expect(mockCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        youtubeVideoId: 'dQw4w9WgXcQ',
        title: VIDEO_TITLE_PENDING,
      }),
    );
    expect(mockQueueAdd).toHaveBeenCalledWith(
      'enrich',
      { videoId: saved._id.toString() },
      expect.objectContaining({ removeOnComplete: true }),
    );
    expect(result.id).toBe(String(saved._id));
    expect(result.youtubeVideoId).toBe('dQw4w9WgXcQ');
    expect(result.title).toBe(VIDEO_TITLE_PENDING);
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

  it('findOne returns dto when found', async () => {
    const oid = new Types.ObjectId();
    mockFindById.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue({
            _id: oid,
            youtubeVideoId: 'vid',
            title: 'Real title',
            description: 'Desc',
            createdAt: new Date('2019-12-31T23:00:00.000Z'),
            sharedBy: { email: 'owner@example.com' },
          }),
        }),
      }),
    });

    const r = await service.findOne(oid.toString());

    expect(r.id).toBe(oid.toString());
    expect(r.title).toBe('Real title');
    expect(r.sharedByEmail).toBe('owner@example.com');
    expect(r.createdAt).toBe('2019-12-31T23:00:00.000Z');
  });

  it('findOne uses empty sharedByEmail and string createdAt when needed', async () => {
    const oid = new Types.ObjectId();
    mockFindById.mockReturnValue({
      populate: jest.fn().mockReturnValue({
        lean: jest.fn().mockReturnValue({
          exec: jest.fn().mockResolvedValue({
            _id: oid,
            youtubeVideoId: 'vid',
            title: 'T',
            description: '',
            createdAt: '2021-05-05T00:00:00.000Z',
            sharedBy: null,
          }),
        }),
      }),
    });

    const r = await service.findOne(oid.toString());

    expect(r.sharedByEmail).toBe('');
    expect(r.createdAt).toBe('2021-05-05T00:00:00.000Z');
  });
});
