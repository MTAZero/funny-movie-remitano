import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Types } from 'mongoose';
import { User } from '../users/user.schema';

export type VideoDocument = HydratedDocument<Video>;

@Schema({ timestamps: true })
export class Video {
  @Prop({ required: true, trim: true })
  youtubeVideoId: string;

  @Prop({ required: true, trim: true })
  title: string;

  @Prop({ default: '', trim: true })
  description: string;

  @Prop({ type: Types.ObjectId, ref: User.name, required: true })
  sharedBy: Types.ObjectId;

  /** Set by `{ timestamps: true }` — declared for typing. */
  createdAt?: Date;

  updatedAt?: Date;
}

export const VideoSchema = SchemaFactory.createForClass(Video);
