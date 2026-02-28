import { useCallback, useEffect, useState } from 'react';
import { fetchIexMarketSnapshot, IexMarketSnapshot } from '../api/iex';

const REFRESH_INTERVAL_MS = 15 * 60 * 1000;

export function useIexMarketData(isLive: boolean) {
  const [snapshot, setSnapshot] = useState<IexMarketSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchIexMarketSnapshot();
      setSnapshot(data);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(`IEX live data unavailable: ${msg}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!isLive) return;
    const id = setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => clearInterval(id);
  }, [isLive, refresh]);

  return { snapshot, loading, error, refresh };
}
