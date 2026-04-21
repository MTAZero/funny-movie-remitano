/**
 * Best-effort title from YouTube oEmbed (no API key). Falls back on failure.
 */
export async function fetchYoutubeOEmbedTitle(
  videoId: string,
): Promise<string> {
  const watchUrl = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(watchUrl)}&format=json`;
  try {
    const res = await fetch(oembedUrl, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      return 'YouTube video';
    }
    const data = (await res.json()) as { title?: string };
    const title = typeof data.title === 'string' ? data.title.trim() : '';
    return title.length > 0 ? title : 'YouTube video';
  } catch {
    return 'YouTube video';
  }
}
