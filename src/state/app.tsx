import { useFocusEffect } from 'expo-router';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { Db } from '../data/db/types';

type AppCtx = {
  db: Db;
  /** Cambia cada vez que se modifica algo: las pantallas lo usan para recargar al instante. */
  version: number;
  bump: () => void;
};

const Ctx = createContext<AppCtx | null>(null);

export function AppProvider({ db, children }: { db: Db; children: ReactNode }) {
  const [version, setVersion] = useState(0);
  const bump = useCallback(() => setVersion((v) => v + 1), []);
  return <Ctx.Provider value={{ db, version, bump }}>{children}</Ctx.Provider>;
}

export function useApp(): AppCtx {
  const c = useContext(Ctx);
  if (!c) throw new Error('useApp fuera de AppProvider');
  return c;
}

/**
 * Carga datos de la base y los recarga al volver a la pantalla o cuando cambia algo.
 * Devuelve `undefined` mientras carga.
 */
export function useQuery<T>(fn: (db: Db) => Promise<T>, deps: unknown[] = []): { data: T | undefined; error: Error | null; reload: () => void } {
  const { db, version } = useApp();
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<Error | null>(null);
  const [tick, setTick] = useState(0);
  const fnRef = useRef(fn);
  useEffect(() => { fnRef.current = fn; });
  const reload = useCallback(() => setTick((t) => t + 1), []);
  useEffect(() => {
    let alive = true;
    fnRef.current(db)
      .then((d) => { if (alive) { setData(d); setError(null); } })
      .catch((e: unknown) => { if (alive) setError(e instanceof Error ? e : new Error(String(e))); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [db, version, tick, ...deps]);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  return { data, error, reload };
}
