import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthContext';
import { SharePage } from './SharePage';

describe('SharePage', () => {
  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('does not call API when token is missing', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const user = userEvent.setup();

    render(
      <AuthProvider>
        <SharePage />
      </AuthProvider>,
    );

    await user.type(
      screen.getByLabelText(/youtube url/i),
      'https://www.youtube.com/watch?v=abc',
    );
    await user.click(screen.getByRole('button', { name: /^share$/i }));

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('posts URL and shows saved title', async () => {
    localStorage.setItem('fm_access_token', 'tok');
    localStorage.setItem(
      'fm_user',
      JSON.stringify({ id: '1', email: 'u@test.com' }),
    );

    const video = {
      id: 'vid1',
      youtubeVideoId: 'abc',
      title: 'Processing…',
      description: '',
      sharedByEmail: 'u@test.com',
      createdAt: new Date().toISOString(),
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.includes('/videos') && init?.method === 'POST') {
        return {
          ok: true,
          text: async () => JSON.stringify(video),
        };
      }
      return { ok: true, text: async () => '[]' };
    });
    vi.stubGlobal('fetch', fetchMock);

    const user = userEvent.setup();
    render(
      <AuthProvider>
        <SharePage />
      </AuthProvider>,
    );

    await user.type(
      screen.getByLabelText(/youtube url/i),
      'https://www.youtube.com/watch?v=abc',
    );
    await user.click(screen.getByRole('button', { name: /^share$/i }));

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Saved:');
    });
    expect(screen.getByRole('status')).toHaveTextContent('Processing…');
    expect(screen.getByRole('status')).toHaveTextContent('vid1');
  });

  it('shows error when share fails', async () => {
    localStorage.setItem('fm_access_token', 'tok');
    localStorage.setItem(
      'fm_user',
      JSON.stringify({ id: '1', email: 'u@test.com' }),
    );

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 400,
        text: async () => JSON.stringify({ message: 'Invalid YouTube URL' }),
      }),
    );

    const user = userEvent.setup();
    render(
      <AuthProvider>
        <SharePage />
      </AuthProvider>,
    );

    await user.type(screen.getByLabelText(/youtube url/i), 'not-a-url');
    await user.click(screen.getByRole('button', { name: /^share$/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid YouTube URL')).toBeInTheDocument();
    });
  });
});
