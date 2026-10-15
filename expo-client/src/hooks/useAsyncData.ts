import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from '@/api/client';

/** Loading, refresh, retry and error state for any async request. */
export function useAsyncData<T>(fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latestRequest = useRef(0);
  const fetcherRef = useRef(fetcher);

  // Keeps the newest fetcher without re-running the load effect on every render.
  useEffect(() => {
    fetcherRef.current = fetcher;
  });

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    const id = ++latestRequest.current;
    if (mode === 'initial') {
      setLoading(true);
      setError(null);
    } else setRefreshing(true);

    try {
      const next = await fetcherRef.current();
      if (id !== latestRequest.current) return; // a newer request replaced this one
      setData(next);
      setError(null);
    } catch (e) {
      if (id !== latestRequest.current) return;
      if (__DEV__) console.warn('[useAsyncData] failed:', e);
      setError(e instanceof ApiError ? e.message : 'Could not load the data.');
    } finally {
      if (id === latestRequest.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void load('initial');
    return () => {
      latestRequest.current += 1; // ignore responses that arrive after unmount
    };
  }, [load]);

  const refresh = useCallback(() => load('refresh'), [load]);
  const retry = useCallback(() => load('initial'), [load]);

  return { data, loading, refreshing, error, refresh, retry };
}
