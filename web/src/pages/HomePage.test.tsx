import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { HomePage } from './HomePage';
import { VideosRefreshProvider } from '../videos/VideosRefreshContext';

const sampleVideo = {
  id: '507f1f77bcf86cd799439011',
  youtubeVideoId: 'dQw4w9WgXcQ',
  title: 'Sample',
  description: 'Desc',
  sharedByEmail: 'user@example.com',
  createdAt: '2020-01-01T00:00:00.000Z',
};

describe('HomePage', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('loads and displays shared videos', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        text: async () => JSON.stringify([sampleVideo]),
      }),
    );

    render(
      <VideosRefreshProvider>
        <HomePage />
      </VideosRefreshProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Sample')).toBeInTheDocument();
    });
    expect(screen.getByText(/Shared by user@example.com/)).toBeInTheDocument();
    expect(
      screen.getByTitle('Sample').getAttribute('src'),
    ).toContain('youtube.com/embed/dQw4w9WgXcQ');
  });

  it('shows error when initial fetch fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 500,
        text: async () => JSON.stringify({ message: 'Server error' }),
      }),
    );

    render(
      <VideosRefreshProvider>
        <HomePage />
      </VideosRefreshProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText(/Server error/)).toBeInTheDocument();
    });
  });
});
