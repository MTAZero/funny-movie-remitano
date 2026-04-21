import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider } from '../auth/AuthContext';
import { LoginPage } from './LoginPage';

function renderLogin(
  initialEntry:
    | string
    | { pathname: string; state?: { from?: string } } = '/login',
) {
  const entries = typeof initialEntry === 'string' ? [initialEntry] : [initialEntry];
  return render(
    <AuthProvider>
      <MemoryRouter initialEntries={entries}>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<div data-testid="home">Home</div>} />
          <Route path="/share" element={<div data-testid="share">Share</div>} />
        </Routes>
      </MemoryRouter>
    </AuthProvider>,
  );
}

describe('LoginPage', () => {
  afterEach(() => {
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('submits credentials and navigates home', async () => {
    const user = userEvent.setup();
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/auth/login')) {
        return {
          ok: true,
          text: async () =>
            JSON.stringify({
              access_token: 'jwt-one',
              user: { id: '507f1f77bcf86cd799439011', email: 'u@test.com' },
            }),
        };
      }
      return { ok: true, text: async () => '[]' };
    });
    vi.stubGlobal('fetch', fetchMock);

    renderLogin('/login');

    await user.type(screen.getByLabelText(/email/i), 'u@test.com');
    await user.type(screen.getByLabelText(/^password$/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByTestId('home')).toBeInTheDocument();
    });
    expect(localStorage.getItem('fm_access_token')).toBe('jwt-one');
  });

  it('navigates to state.from when login succeeds', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        text: async () =>
          JSON.stringify({
            access_token: 'jwt',
            user: { id: '1', email: 'u@test.com' },
          }),
      }),
    );

    renderLogin({ pathname: '/login', state: { from: '/share' } });

    await user.type(screen.getByLabelText(/email/i), 'u@test.com');
    await user.type(screen.getByLabelText(/^password$/i), 'password123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByTestId('share')).toBeInTheDocument();
    });
  });

  it('shows API error message on failure', async () => {
    const user = userEvent.setup();
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
        text: async () => JSON.stringify({ message: 'Invalid credentials' }),
      }),
    );

    renderLogin();

    await user.type(screen.getByLabelText(/email/i), 'bad@test.com');
    await user.type(screen.getByLabelText(/^password$/i), 'wrong');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByText('Invalid credentials')).toBeInTheDocument();
    });
  });
});
