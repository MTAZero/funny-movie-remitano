import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import type { JwtUser } from '../auth/types/jwt-user';
import { Video, VideoDocument } from './video.schema';
import type { ShareVideoDto } from './dto/share-video.dto';
import { extractYoutubeVideoId } from './youtube-video-id.util';
import { fetchYoutubeOEmbedTitle } from './youtube-oembed.util';

export interface VideoResponseDto {
  id: string;
  youtubeVideoId: string;
  title: string;
  description: string;
  sharedByEmail: string;
  createdAt: string;
}

@Injectable()
export class VideosService {
  constructor(
    @InjectModel(Video.name) private readonly videoModel: Model<VideoDocument>,
  ) {}

  async share(dto: ShareVideoDto, user: JwtUser): Promise<VideoResponseDto> {
    const youtubeVideoId = extractYoutubeVideoId(dto.url);
    if (!youtubeVideoId) {
      throw new BadRequestException(
        'Invalid YouTube URL or video id; supported: watch, youtu.be, shorts, embed, or bare id',
      );
    }

    const title = await fetchYoutubeOEmbedTitle(youtubeVideoId);
    const doc = await this.videoModel.create({
      youtubeVideoId,
      title,
      description: '',
      sharedBy: new Types.ObjectId(user.userId),
    });

    return this.toDto(doc, user.email);
  }

  async findAll(): Promise<VideoResponseDto[]> {
    const rows = await this.videoModel
      .find()
      .sort({ createdAt: -1 })
      .populate<{ email: string }>('sharedBy', 'email')
      .lean()
      .exec();

    return rows.map((row) => {
      const shared = row.sharedBy as unknown as { email?: string } | null;
      const email =
        shared && typeof shared.email === 'string' ? shared.email : '';
      return {
        id: String(row._id),
        youtubeVideoId: row.youtubeVideoId,
        title: row.title,
        description: row.description ?? '',
        sharedByEmail: email,
        createdAt:
          row.createdAt instanceof Date
            ? row.createdAt.toISOString()
            : String(row.createdAt),
      };
    });
  }

  async findOne(id: string): Promise<VideoResponseDto> {
    if (!Types.ObjectId.isValid(id)) {
      throw new NotFoundException('Video not found');
    }
    const row = await this.videoModel
      .findById(id)
      .populate<{ email: string }>('sharedBy', 'email')
      .lean()
      .exec();
    if (!row) {
      throw new NotFoundException('Video not found');
    }
    const shared = row.sharedBy as unknown as { email?: string } | null;
    const email =
      shared && typeof shared.email === 'string' ? shared.email : '';
    return {
      id: String(row._id),
      youtubeVideoId: row.youtubeVideoId,
      title: row.title,
      description: row.description ?? '',
      sharedByEmail: email,
      createdAt:
        row.createdAt instanceof Date
          ? row.createdAt.toISOString()
          : String(row.createdAt),
    };
  }

  private toDto(
    doc: VideoDocument,
    sharedByEmailFallback: string,
  ): VideoResponseDto {
    return {
      id: doc._id.toString(),
      youtubeVideoId: doc.youtubeVideoId,
      title: doc.title,
      description: doc.description ?? '',
      sharedByEmail: sharedByEmailFallback,
      createdAt:
        doc.createdAt instanceof Date
          ? doc.createdAt.toISOString()
          : new Date().toISOString(),
    };
  }
}
