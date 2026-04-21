/**
 * Best-effort metadata from YouTube oEmbed (no API key). Falls back on failure.
 * `description` uses `author_name` when present (YouTube oEmbed has no separate description field).
 */
export interface YoutubeOembedMetadata {
  title: string;
  description: string;
}

export async function fetchYoutubeOembedMetadata(
  videoId: string,
): Promise<YoutubeOembedMetadata> {
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
  try {
    const res = await fetch(oembedUrl, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return { title: 'YouTube video', description: '' };
    }
    const data = (await res.json()) as {
      title?: string;
      author_name?: string;
    };
    const titleRaw = typeof data.title === 'string' ? data.title.trim() : '';
    const title = titleRaw.length > 0 ? titleRaw : 'YouTube video';
    const author =
      typeof data.author_name === 'string' ? data.author_name.trim() : '';
    return { title, description: author };
  } catch {
    return { title: 'YouTube video', description: '' };
  }
}

export async function fetchYoutubeOEmbedTitle(
  videoId: string,
): Promise<string> {
  const m = await fetchYoutubeOembedMetadata(videoId);
  return m.title;
}
