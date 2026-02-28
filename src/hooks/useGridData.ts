import { useState, useEffect, useCallback } from 'react';
import { GridSnapshot } from '../types';
import { fetchNppSnapshot } from '../api/npp';

const REFRESH_INTERVAL_MS = 60 * 1000; // NPP updates frequently; poll every minute.

export type DataSource = 'live' | 'loading' | 'error';

export interface GridDataQuality {
  primaryGridSource: 'npp';
}

export function useGridData() {
  const [data, setData] = useState<GridSnapshot | null>(null);
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isLive, setIsLive] = useState(true);
  const [source, setSource] = useState<DataSource>('loading');
  const [error, setError] = useState<string | null>(null);
  const [quality] = useState<GridDataQuality>({ primaryGridSource: 'npp' });

  const fetchReal = useCallback(async () => {
    setSource('loading');
    setError(null);
    try {
      const snapshot = await fetchNppSnapshot();
      setData(snapshot);
      setLastUpdated(new Date());
      setSource('live');
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setSource('error');
      setError(`NPP data unavailable: ${msg}`);
    }
  }, []);

  useEffect(() => {
    fetchReal();
    if (!isLive) return;
    const id = setInterval(fetchReal, REFRESH_INTERVAL_MS);
    return () => clearInterval(id);
  }, [isLive, fetchReal]);

  const refresh = useCallback(() => {
    fetchReal();
  }, [fetchReal]);

  return { data, lastUpdated, isLive, setIsLive, refresh, source, error, quality };
}
