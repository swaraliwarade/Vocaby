import { useCallback, useEffect, useRef, useState } from 'react';
import * as store from '@/lib/store';

export function useVocaby() {
  const [state, setState] = useState(null);
  const [aiAvailable, setAiAvailable] = useState(null);
  const stateRef = useRef(null);

  useEffect(() => {
    const s = store.loadState();
    stateRef.current = s;
    setState(s);
  }, []);

  useEffect(() => {
    let mounted = true;
    fetch('/api/ai/status')
      .then((r) => r.json())
      .then((d) => mounted && setAiAvailable(Boolean(d.available)))
      .catch(() => mounted && setAiAvailable(false));
    return () => {
      mounted = false;
    };
  }, []);

  const set = useCallback((fn) => {
    setState((prev) => {
      const base = prev || stateRef.current || store.loadState();
      const next = fn(base);
      store.saveState(next);
      stateRef.current = next;
      return next;
    });
  }, []);

  const saveProfile = useCallback((profile) => set((s) => store.setProfile(s, profile)), [set]);
  const resetAll = useCallback(() => {
    const fresh = store.resetState();
    stateRef.current = fresh;
    setState(fresh);
  }, []);

  return {
    state,
    loading: state === null,
    aiAvailable,
    set,
    saveProfile,
    resetAll,
  };
}
