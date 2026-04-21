import { VideoSchema } from './video.schema';

describe('VideoSchema', () => {
  it('defines video fields and sharedBy ref', () => {
    expect(VideoSchema.path('youtubeVideoId')?.isRequired).toBe(true);
    expect(VideoSchema.path('title')?.isRequired).toBe(true);
    const desc = VideoSchema.path('description');
    expect(desc).toBeDefined();
    const sharedBy = VideoSchema.path('sharedBy');
    expect(sharedBy).toBeDefined();
    expect((sharedBy as { options?: { ref?: string } }).options?.ref).toBe(
      'User',
    );
  });

  it('enables timestamps', () => {
    expect(VideoSchema.options.timestamps).toBe(true);
  });
});
