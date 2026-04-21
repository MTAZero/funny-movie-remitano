import { fetchYoutubeOEmbedTitle } from './youtube-oembed.util';

describe('fetchYoutubeOEmbedTitle', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('returns title from oEmbed JSON', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ title: '  My Title  ' }),
    });

    await expect(fetchYoutubeOEmbedTitle('dQw4w9WgXcQ')).resolves.toBe(
      'My Title',
    );
  });

  it('returns fallback when response not ok', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: false,
      status: 404,
    });

    await expect(fetchYoutubeOEmbedTitle('dQw4w9WgXcQ')).resolves.toBe(
      'YouTube video',
    );
  });

  it('returns fallback on network error', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('network'));

    await expect(fetchYoutubeOEmbedTitle('dQw4w9WgXcQ')).resolves.toBe(
      'YouTube video',
    );
  });
});
