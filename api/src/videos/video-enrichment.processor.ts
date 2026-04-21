import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Job } from 'bullmq';
import { Model } from 'mongoose';
import { EventsGateway } from '../events/events.gateway';
import { VIDEO_ENRICHMENT_QUEUE } from './video.constants';
import type { VideoDocument } from './video.schema';
import { Video } from './video.schema';
import { fetchYoutubeOembedMetadata } from './youtube-oembed.util';

@Processor(VIDEO_ENRICHMENT_QUEUE)
export class VideoEnrichmentProcessor extends WorkerHost {
  private readonly logger = new Logger(VideoEnrichmentProcessor.name);

  constructor(
    @InjectModel(Video.name) private readonly videoModel: Model<VideoDocument>,
    private readonly eventsGateway: EventsGateway,
  ) {
    super();
  }

  async process(job: Job<{ videoId: string }>): Promise<void> {
    const video = await this.videoModel
      .findById(job.data.videoId)
      .populate<{ email: string }>('sharedBy', 'email')
      .exec();
    if (!video) {
      this.logger.warn(`Video ${job.data.videoId} not found for enrichment`);
      return;
    }

    const meta = await fetchYoutubeOembedMetadata(video.youtubeVideoId);
    await this.videoModel.updateOne(
      { _id: video._id },
      { $set: { title: meta.title, description: meta.description } },
    );

    const shared = video.sharedBy as unknown as { email?: string } | null;
    const sharedByEmail =
      shared && typeof shared.email === 'string' ? shared.email : '';

    this.eventsGateway.emitVideoShared({
      videoId: video._id.toString(),
      title: meta.title,
      sharedByEmail,
    });
  }
}
