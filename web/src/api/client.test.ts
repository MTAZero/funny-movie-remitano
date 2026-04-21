import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiFetch } from './client';

vi.mock('../config', () => ({
  getApiBaseUrl: () => 'http://localhost:3000',
}));

describe('apiFetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sets Authorization when token is provided', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      text: async () => '{"ok":true}',
    });
    vi.stubGlobal('fetch', fetchMock);

    await apiFetch('/videos', { token: 'secret-token' });

    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:3000/videos',
      expect.anything(),
    );
    const init = fetchMock.mock.calls[0][1] as RequestInit;
    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer secret-token');
  });

  it('returns undefined for empty response body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, text: async () => '' }),
    );
    const result = await apiFetch('/empty');
    expect(result).toBeUndefined();
  });

  it('throws ApiError with joined array message', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 422,
        text: async () =>
          JSON.stringify({ message: ['first', 'second'] }),
      }),
    );

    await expect(apiFetch('/bad')).rejects.toMatchObject({
      name: 'ApiError',
      status: 422,
      message: 'first, second',
    });
  });

  it('uses raw text when JSON parse fails in error body', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => 'not-json',
      }),
    );

    try {
      await apiFetch('/bad');
      expect.fail('expected throw');
    } catch (e) {
      expect(e).toBeInstanceOf(ApiError);
      expect((e as ApiError).message).toBe('not-json');
    }
  });
});
