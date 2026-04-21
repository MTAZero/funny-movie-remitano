import { getApiBaseUrl } from '../config';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function parseErrorMessage(text: string): string {
  try {
    const j = JSON.parse(text) as { message?: unknown };
    if (typeof j.message === 'string') {
      return j.message;
    }
    if (Array.isArray(j.message)) {
      return j.message.map(String).join(', ');
    }
  } catch {
    // use raw text
  }
  return text || 'Request failed';
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit & { token?: string | null } = {},
): Promise<T> {
  const { token, headers: initHeaders, ...rest } = init;
  const base = getApiBaseUrl();
  const headers = new Headers(initHeaders);
  if (!headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const res = await fetch(`${base}${path}`, { ...rest, headers });
  const text = await res.text();
  if (!res.ok) {
    throw new ApiError(res.status, parseErrorMessage(text));
  }
  if (!text) {
    return undefined as T;
  }
  return JSON.parse(text) as T;
}
