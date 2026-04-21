import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { AuthProvider } from '../auth/AuthContext';
import { ProtectedRoute } from './ProtectedRoute';

describe('ProtectedRoute', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('redirects unauthenticated users to login', async () => {
    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/share']}>
          <Routes>
            <Route path="/login" element={<div>Login page</div>} />
            <Route
              path="/share"
              element={
                <ProtectedRoute>
                  <div>Protected content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Login page')).toBeInTheDocument();
    });
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument();
  });

  it('renders children when token is present', async () => {
    localStorage.setItem('fm_access_token', 'fake-jwt');
    localStorage.setItem(
      'fm_user',
      JSON.stringify({ id: 'u1', email: 'a@example.com' }),
    );

    render(
      <AuthProvider>
        <MemoryRouter initialEntries={['/share']}>
          <Routes>
            <Route path="/login" element={<div>Login page</div>} />
            <Route
              path="/share"
              element={
                <ProtectedRoute>
                  <div>Protected content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthProvider>,
    );

    await waitFor(() => {
      expect(screen.getByText('Protected content')).toBeInTheDocument();
    });
  });
});
