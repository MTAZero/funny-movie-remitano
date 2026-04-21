import { Link, Outlet } from 'react-router-dom';
import { useCallback } from 'react';
import { useAuth } from '../auth/AuthContext';
import { useNotify } from '../notify/NotifyContext';
import { useVideosRefresh } from '../videos/VideosRefreshContext';
import { useVideoSocket } from '../hooks/useVideoSocket';

export function Shell() {
  const { token, user, ready, logout } = useAuth();
  const { banner, notify, dismiss } = useNotify();
  const { bumpListVersion } = useVideosRefresh();

  const onShared = useCallback(
    (message: string) => {
      notify(message);
      bumpListVersion();
    },
    [notify, bumpListVersion],
  );

  useVideoSocket(token, user, onShared);

  return (
    <div className="shell">
      {banner ? (
        <div className="shell__banner" role="status">
          <span>{banner}</span>
          <button type="button" className="shell__banner-dismiss" onClick={dismiss}>
            Dismiss
          </button>
        </div>
      ) : null}

      <header className="shell__header">
        <Link to="/" className="shell__brand">
          Funny Movies
        </Link>
        <nav className="shell__nav">
          {!ready ? (
            <span className="shell__muted">…</span>
          ) : user ? (
            <>
              <span className="shell__welcome" data-testid="welcome">
                Welcome, {user.email}
              </span>
              <Link to="/share">Share a movie</Link>
              <button type="button" className="shell__linkbtn" onClick={logout}>
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login">Log in</Link>
              <Link to="/register">Register</Link>
            </>
          )}
        </nav>
      </header>

      <main className="shell__main">
        <Outlet />
      </main>
    </div>
  );
}
