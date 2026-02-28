import { useCallback, useEffect, useState } from 'react';
import {
  fetchNppOperationsSnapshot,
  NppPlantOperationalRow,
  NppRegionOperationalRow,
  NppStateOperationalRow,
} from '../api/npp';

const REFRESH_INTERVAL_MS = 15 * 60 * 1000;

export function useNppOperationsData(isLive: boolean) {
  const [regions, setRegions] = useState<NppRegionOperationalRow[]>([]);
  const [states, setStates] = useState<NppStateOperationalRow[]>([]);
  const [plants, setPlants] = useState<NppPlantOperationalRow[]>([]);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const snapshot = await fetchNppOperationsSnapshot();
      setRegions(snapshot.regions);
      setStates(snapshot.states);
      setPlants(snapshot.plants);
      setLastUpdated(snapshot.timestamp);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setError(`NPP regional/state endpoints unavailable: ${msg}`);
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

  return { regions, states, plants, lastUpdated, loading, error, refresh };
}
