import { afterEach, describe, expect, it, vi } from 'vitest';

describe('getApiBaseUrl', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it('returns empty string when VITE_API_URL is empty', async () => {
    vi.stubEnv('VITE_API_URL', '');
    const { getApiBaseUrl } = await import('./config');
    expect(getApiBaseUrl()).toBe('');
  });

  it('strips trailing slash from explicit URL', async () => {
    vi.stubEnv('VITE_API_URL', 'https://api.example.com/');
    const { getApiBaseUrl } = await import('./config');
    expect(getApiBaseUrl()).toBe('https://api.example.com');
  });

  it('defaults to localhost:3000 when VITE_API_URL is unset', async () => {
    vi.stubEnv('VITE_API_URL', undefined);
    const { getApiBaseUrl } = await import('./config');
    expect(getApiBaseUrl()).toBe('http://localhost:3000');
  });
});
