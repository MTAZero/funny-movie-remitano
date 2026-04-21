/**
 * Normalizes input and returns a YouTube video id when recognized, else null.
 * Supports watch URLs, youtu.be, /shorts/, /embed/, and bare 11-char ids.
 */
export function extractYoutubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  if (isLikelyVideoId(trimmed)) {
    return trimmed;
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase();
  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0]?.split('?')[0];
    return isLikelyVideoId(id) ? id : null;
  }

  if (!host.endsWith('youtube.com')) {
    return null;
  }

  if (url.pathname.startsWith('/shorts/')) {
    const id = url.pathname.split('/').filter(Boolean)[1]?.split('?')[0];
    return isLikelyVideoId(id) ? id : null;
  }

  if (url.pathname.startsWith('/embed/')) {
    const id = url.pathname.split('/').filter(Boolean)[1]?.split('?')[0];
    return isLikelyVideoId(id) ? id : null;
  }

  const v = url.searchParams.get('v');
  if (v && isLikelyVideoId(v)) {
    return v;
  }

  return null;
}

/** YouTube ids are typically 11 chars from [A-Za-z0-9_-]. */
function isLikelyVideoId(value: string | undefined): value is string {
  return !!value && /^[a-zA-Z0-9_-]{11}$/.test(value);
}
