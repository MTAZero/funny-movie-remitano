import { useEffect, useState } from 'react';
import { apiFetch } from '../api/client';
import type { VideoDto } from '../types/video';
import { useVideosRefresh } from '../videos/VideosRefreshContext';

export function HomePage() {
  const { version } = useVideosRefresh();
  const [videos, setVideos] = useState<VideoDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await apiFetch<VideoDto[]>('/videos', { method: 'GET' });
        if (!cancelled) {
          setVideos(list);
          setError(null);
        }
      } catch (e) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : 'Failed to load videos';
          if (version === 0) {
            setError(msg);
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [version]);

  if (error) {
    return <p className="page-error">{error}</p>;
  }

  if (videos === null) {
    return <p className="page-muted">Loading videos…</p>;
  }

  if (videos.length === 0) {
    return <p className="page-muted">No videos yet. Sign in and share one.</p>;
  }

  return (
    <section className="video-list">
      <h1 className="video-list__title">Shared videos</h1>
      <ul className="video-list__grid">
        {videos.map((v) => (
          <li key={v.id} className="video-card">
            <div className="video-card__embed">
              <iframe
                title={v.title}
                src={`https://www.youtube.com/embed/${encodeURIComponent(v.youtubeVideoId)}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <h2 className="video-card__title">{v.title}</h2>
            <p className="video-card__meta">Shared by {v.sharedByEmail}</p>
            {v.description ? (
              <p className="video-card__desc">{v.description}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
