import { createContext, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { DemoRepository } from '../data/demoRepository';
import type { Profile } from '../domain/types';
import { createApi, type Api } from '../services/api';

type Session = { api: Api; me: Profile | null; setMe: (p: Profile | null) => void };
const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const [me, setState] = useState<Profile | null>(null);
  const meRef = useRef<Profile | null>(null);
  const api = useMemo(
    () => createApi(new DemoRepository(), () =>
      meRef.current ? { id: meRef.current.id, idStatus: meRef.current.idStatus } : null),
    [],
  );
  const value = useMemo(
    () => ({ api, me, setMe: (p: Profile | null) => { meRef.current = p; setState(p); } }),
    [api, me],
  );
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const s = useContext(SessionContext);
  if (!s) throw new Error('useSession: walang SessionProvider');
  return s;
}
