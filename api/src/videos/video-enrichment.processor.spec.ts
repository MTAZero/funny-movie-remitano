import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { Types } from 'mongoose';
import { EventsGateway } from '../events/events.gateway';
import { Video } from './video.schema';
import { VideoEnrichmentProcessor } from './video-enrichment.processor';
import * as oembed from './youtube-oembed.util';

describe('VideoEnrichmentProcessor', () => {
  let processor: VideoEnrichmentProcessor;
  let mockUpdateOne: jest.Mock;
  let mockExec: jest.Mock;
  let emitVideoShared: jest.Mock;

  afterEach(() => {
    jest.restoreAllMocks();
  });

  beforeEach(async () => {
    mockUpdateOne = jest.fn().mockResolvedValue({ acknowledged: true });
    mockExec = jest.fn();
    emitVideoShared = jest.fn();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VideoEnrichmentProcessor,
        {
          provide: getModelToken(Video.name),
          useValue: {
            findById: jest.fn().mockReturnValue({
              populate: jest.fn().mockReturnValue({ exec: mockExec }),
            }),
            updateOne: mockUpdateOne,
          },
        },
        {
          provide: EventsGateway,
          useValue: { emitVideoShared },
        },
      ],
    }).compile();

    processor = module.get(VideoEnrichmentProcessor);
  });

  it('updates video and emits after oEmbed', async () => {
    const vid = new Types.ObjectId();
    mockExec.mockResolvedValue({
      _id: vid,
      youtubeVideoId: 'abc',
      sharedBy: { email: 'u@example.com' },
    });
    jest.spyOn(oembed, 'fetchYoutubeOembedMetadata').mockResolvedValue({
      title: 'T',
      description: 'Author',
    });

    await processor.process({
      data: { videoId: vid.toString() },
    } as never);

    expect(mockUpdateOne).toHaveBeenCalledWith(
      { _id: vid },
      { $set: { title: 'T', description: 'Author' } },
    );
    expect(emitVideoShared).toHaveBeenCalledWith({
      videoId: vid.toString(),
      title: 'T',
      sharedByEmail: 'u@example.com',
    });
  });

  it('skips when video missing', async () => {
    mockExec.mockResolvedValue(null);
    const spy = jest.spyOn(oembed, 'fetchYoutubeOembedMetadata');

    await processor.process({
      data: { videoId: new Types.ObjectId().toString() },
    } as never);

    expect(spy).not.toHaveBeenCalled();
    expect(emitVideoShared).not.toHaveBeenCalled();
  });

  it('emits with empty sharedByEmail when populate has no email', async () => {
    const vid = new Types.ObjectId();
    mockExec.mockResolvedValue({
      _id: vid,
      youtubeVideoId: 'abc',
      sharedBy: {},
    });
    jest.spyOn(oembed, 'fetchYoutubeOembedMetadata').mockResolvedValue({
      title: 'Only title',
      description: '',
    });

    await processor.process({
      data: { videoId: vid.toString() },
    } as never);

    expect(emitVideoShared).toHaveBeenCalledWith({
      videoId: vid.toString(),
      title: 'Only title',
      sharedByEmail: '',
    });
  });
});
