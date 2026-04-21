import type { ReactNode } from 'react';
import { useEffect } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../auth/AuthContext';
import { AuthProvider } from '../auth/AuthContext';
import { NotifyProvider, useNotify } from '../notify/NotifyContext';
import { VideosRefreshProvider } from '../videos/VideosRefreshContext';
import { Shell } from './Shell';

/** Simulates server push: invokes onShared once when user is authenticated. */
vi.mock('../hooks/useVideoSocket', () => ({
  useVideoSocket: (
    token: string | null,
    user: AuthUser | null,
    onShared: (message: string) => void,
  ) => {
    useEffect(() => {
      if (token && user) {
        onShared(`${user.email} shared: Test video`);
      }
    }, [token, user, onShared]);
  },
}));

function BannerProbe() {
  const { notify } = useNotify();
  return (
    <button type="button" onClick={() => notify('Socket message')}>
      fire-notify
    </button>
  );
}

function renderWithShell(
  initialPath: string,
  outlet: ReactNode = <div>Outlet home</div>,
) {
  return render(
    <AuthProvider>
      <NotifyProvider>
        <VideosRefreshProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <Routes>
              <Route element={<Shell />}>
                <Route path="/" element={outlet} />
              </Route>
            </Routes>
          </MemoryRouter>
        </VideosRefreshProvider>
      </NotifyProvider>
    </AuthProvider>,
  );
}

describe('Shell', () => {
  afterEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('shows guest links when not logged in', async () => {
    renderWithShell('/');
    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument();
    });
    expect(screen.getByRole('link', { name: 'Register' })).toBeInTheDocument();
    expect(screen.getByText('Funny Movies')).toBeInTheDocument();
  });

  it('shows welcome and logout when session exists in localStorage', async () => {
    localStorage.setItem('fm_access_token', 'tok');
    localStorage.setItem(
      'fm_user',
      JSON.stringify({ id: 'u1', email: 'hi@example.com' }),
    );

    renderWithShell('/');
    await waitFor(() => {
      expect(screen.getByTestId('welcome')).toHaveTextContent(
        'Welcome, hi@example.com',
      );
    });
    expect(screen.getByRole('link', { name: 'Share a movie' })).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Log out' }));
    await waitFor(() => {
      expect(screen.getByRole('link', { name: 'Log in' })).toBeInTheDocument();
    });
  });

  it('shows notify banner and dismiss clears it', async () => {
    localStorage.setItem('fm_access_token', 'tok');
    localStorage.setItem(
      'fm_user',
      JSON.stringify({ id: 'u1', email: 'hi@example.com' }),
    );

    renderWithShell(
      '/',
      <>
        <BannerProbe />
        <div>Outlet home</div>
      </>,
    );

    await waitFor(() => expect(screen.getByTestId('welcome')).toBeInTheDocument());

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'fire-notify' }));

    expect(screen.getByRole('status')).toHaveTextContent('Socket message');
    await user.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
