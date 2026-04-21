import { render, renderHook, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { VideosRefreshProvider, useVideosRefresh } from './VideosRefreshContext';

function VersionProbe() {
  const { version, bumpListVersion } = useVideosRefresh();
  return (
    <div>
      <span data-testid="version">{version}</span>
      <button type="button" onClick={bumpListVersion}>
        bump
      </button>
    </div>
  );
}

describe('VideosRefreshProvider', () => {
  it('increments version when bumpListVersion runs', async () => {
    const user = userEvent.setup();
    render(
      <VideosRefreshProvider>
        <VersionProbe />
      </VideosRefreshProvider>,
    );

    expect(screen.getByTestId('version')).toHaveTextContent('0');

    await user.click(screen.getByRole('button', { name: 'bump' }));

    expect(screen.getByTestId('version')).toHaveTextContent('1');
  });

  it('throws when useVideosRefresh is used outside provider', () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      expect(() => renderHook(() => useVideosRefresh())).toThrow(
        /useVideosRefresh must be used within VideosRefreshProvider/,
      );
    } finally {
      err.mockRestore();
    }
  });
});
