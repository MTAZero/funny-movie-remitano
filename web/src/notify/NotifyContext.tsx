/* eslint-disable react-refresh/only-export-components -- context + hook pattern */
import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

interface NotifyContextValue {
  banner: string | null;
  notify: (message: string) => void;
  dismiss: () => void;
}

const NotifyContext = createContext<NotifyContextValue | null>(null);

export function NotifyProvider({ children }: { children: ReactNode }) {
  const [banner, setBanner] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setBanner(message);
  }, []);

  const dismiss = useCallback(() => {
    setBanner(null);
  }, []);

  const value = useMemo(
    () => ({ banner, notify, dismiss }),
    [banner, notify, dismiss],
  );

  return (
    <NotifyContext.Provider value={value}>{children}</NotifyContext.Provider>
  );
}

export function useNotify(): NotifyContextValue {
  const ctx = useContext(NotifyContext);
  if (!ctx) {
    throw new Error('useNotify must be used within NotifyProvider');
  }
  return ctx;
}
