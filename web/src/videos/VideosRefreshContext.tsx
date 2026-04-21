/* eslint-disable react-refresh/only-export-components -- context + hook pattern */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface VideosRefreshContextValue {
  /** Incremented when the list should reload (e.g. after `video.shared` socket). */
  version: number;
  bumpListVersion: () => void;
}

const VideosRefreshContext = createContext<VideosRefreshContextValue | null>(
  null,
);

export function VideosRefreshProvider({ children }: { children: ReactNode }) {
  const [version, setVersion] = useState(0);

  const bumpListVersion = useCallback(() => {
    setVersion((v) => v + 1);
  }, []);

  const value = useMemo(
    () => ({ version, bumpListVersion }),
    [version, bumpListVersion],
  );

  return (
    <VideosRefreshContext.Provider value={value}>
      {children}
    </VideosRefreshContext.Provider>
  );
}

export function useVideosRefresh(): VideosRefreshContextValue {
  const ctx = useContext(VideosRefreshContext);
  if (!ctx) {
    throw new Error('useVideosRefresh must be used within VideosRefreshProvider');
  }
  return ctx;
}
