import { FormEvent, useState } from 'react';
import { apiFetch, ApiError } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import type { VideoDto } from '../types/video';

export function SharePage() {
  const { token } = useAuth();
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [last, setLast] = useState<VideoDto | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!token) {
      return;
    }
    setError(null);
    setLoading(true);
    setLast(null);
    try {
      const video = await apiFetch<VideoDto>('/videos', {
        method: 'POST',
        token,
        body: JSON.stringify({ url: url.trim() }),
      });
      setLast(video);
      setUrl('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not share video');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="share-page">
      <h1>Share a YouTube video</h1>
      <p className="share-page__hint">
        Paste a watch URL, youtu.be link, or video id. Title loads in the background after
        you submit.
      </p>
      <form className="auth-form" onSubmit={onSubmit}>
        <label className="field">
          <span>YouTube URL</span>
          <input
            type="text"
            placeholder="https://www.youtube.com/watch?v=…"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            required
          />
        </label>
        {error ? <p className="field-error">{error}</p> : null}
        <button type="submit" disabled={loading}>
          {loading ? 'Sharing…' : 'Share'}
        </button>
      </form>
      {last ? (
        <p className="share-page__ok" role="status">
          Saved: <strong>{last.title}</strong> (id {last.id})
        </p>
      ) : null}
    </section>
  );
}
