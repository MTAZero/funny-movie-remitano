import { extractYoutubeVideoId } from './youtube-video-id.util';

describe('extractYoutubeVideoId', () => {
  const id = 'dQw4w9WgXcQ';

  it('returns null for empty or whitespace', () => {
    expect(extractYoutubeVideoId('')).toBeNull();
    expect(extractYoutubeVideoId('   ')).toBeNull();
  });

  it('accepts bare 11-char video id', () => {
    expect(extractYoutubeVideoId(id)).toBe(id);
    expect(extractYoutubeVideoId(`  ${id}  `)).toBe(id);
  });

  it('rejects invalid bare id length or chars', () => {
    expect(extractYoutubeVideoId('short')).toBeNull();
    expect(extractYoutubeVideoId('dQw4w9WgXcQ!')).toBeNull();
  });

  it('parses watch URLs (www and query params)', () => {
    expect(extractYoutubeVideoId(`https://www.youtube.com/watch?v=${id}`)).toBe(
      id,
    );
    expect(
      extractYoutubeVideoId(
        `https://www.youtube.com/watch?v=${id}&t=42s&feature=share`,
      ),
    ).toBe(id);
  });

  it('parses m.youtube.com watch URL', () => {
    expect(extractYoutubeVideoId(`https://m.youtube.com/watch?v=${id}`)).toBe(
      id,
    );
  });

  it('parses youtu.be short links', () => {
    expect(extractYoutubeVideoId(`https://youtu.be/${id}`)).toBe(id);
    expect(extractYoutubeVideoId(`https://youtu.be/${id}?si=abc`)).toBe(id);
  });

  it('parses /shorts/ and /embed/', () => {
    expect(extractYoutubeVideoId(`https://www.youtube.com/shorts/${id}`)).toBe(
      id,
    );
    expect(extractYoutubeVideoId(`https://www.youtube.com/embed/${id}`)).toBe(
      id,
    );
  });

  it('returns null for unknown hosts or missing v', () => {
    expect(
      extractYoutubeVideoId('https://example.com/watch?v=' + id),
    ).toBeNull();
    expect(extractYoutubeVideoId('https://www.youtube.com/watch')).toBeNull();
    expect(extractYoutubeVideoId('not-a-url')).toBeNull();
  });

  it('returns null when youtu.be path id is invalid', () => {
    expect(extractYoutubeVideoId('https://youtu.be/short')).toBeNull();
    expect(extractYoutubeVideoId('https://youtu.be/')).toBeNull();
  });

  it('returns null when shorts or embed segment is not a valid id', () => {
    expect(
      extractYoutubeVideoId('https://www.youtube.com/shorts/bad'),
    ).toBeNull();
    expect(
      extractYoutubeVideoId('https://www.youtube.com/embed/xx'),
    ).toBeNull();
  });

  it('returns null when watch v param is missing or invalid', () => {
    expect(
      extractYoutubeVideoId('https://www.youtube.com/watch?v=tooshort'),
    ).toBeNull();
    expect(
      extractYoutubeVideoId(`https://www.youtube.com/watch?foo=${id}`),
    ).toBeNull();
  });
});
