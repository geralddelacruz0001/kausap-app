import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import { toAppError, type AppError } from '../core/errors';

/** Kumukuha ng data tuwing bumabalik sa screen; binabalewala ang lumang sagot. */
export function useQuery<T>(fn: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<AppError>();
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const ticket = ++latest.current;
    try {
      const result = await fn();
      if (ticket === latest.current) { setData(result); setError(undefined); }
    } catch (e) {
      if (ticket === latest.current) setError(toAppError(e));
    }
  }, [fn]);

  useFocusEffect(useCallback(() => {
    void reload();
    return () => { latest.current++; };
  }, [reload]));

  return { data, error, reload };
}

/** Para sa mga button: may busy state, iwas double-tap, at hinuhuli ang error. */
export function useAction() {
  const [error, setError] = useState<AppError>();
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  const run = useCallback(async (fn: () => Promise<unknown>) => {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    setError(undefined);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(toAppError(e));
      return false;
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }, []);

  return { run, busy, error };
}
