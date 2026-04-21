/**
 * Base URL for REST + Socket.io (no trailing slash).
 * - Default: `http://localhost:3000` (use with API CORS).
 * - Set `VITE_API_URL=` (empty) in `.env.local` to use same-origin requests + Vite proxy (see `vite.config.ts`).
 */
export function getApiBaseUrl(): string {
  const raw = import.meta.env.VITE_API_URL;
  if (raw === '') {
    return '';
  }
  if (raw !== undefined && raw !== null && String(raw).trim() !== '') {
    return String(raw).replace(/\/$/, '');
  }
  return 'http://localhost:3000';
}
