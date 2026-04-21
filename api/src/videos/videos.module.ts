import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../auth/auth.module';
import { EventsModule } from '../events/events.module';
import { VIDEO_ENRICHMENT_QUEUE } from './video.constants';
import { VideoEnrichmentProcessor } from './video-enrichment.processor';
import { Video, VideoSchema } from './video.schema';
import { VideosController } from './videos.controller';
import { VideosService } from './videos.service';

/**
 * E2E: `E2E_SKIP_BULL_WORKER=1` omits the BullMQ worker so suites that do not
 * process video jobs avoid Redis/ioredis teardown races with Jest.
 */
const skipBullWorker =
  process.env.E2E_SKIP_BULL_WORKER === '1' ||
  process.env.E2E_SKIP_BULL_WORKER === 'true';

@Module({
  imports: [
    AuthModule,
    BullModule.registerQueue({ name: VIDEO_ENRICHMENT_QUEUE }),
    EventsModule,
    MongooseModule.forFeature([{ name: Video.name, schema: VideoSchema }]),
  ],
  controllers: [VideosController],
  providers: [
    VideosService,
    ...(skipBullWorker ? [] : [VideoEnrichmentProcessor]),
  ],
  exports: [MongooseModule, VideosService],
})
export class VideosModule {}
