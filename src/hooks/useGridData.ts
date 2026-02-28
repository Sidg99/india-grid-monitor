import { useState, useEffect, useCallback } from 'react';
import { GridSnapshot } from '../types';
import { buildSnapshot } from '../data/gridSimulator';
import {
  fetchMixLatest,
  fetchMixHistory,
  fetchCarbonLatest,
  fetchCarbonHistory,
  fetchAllRegions,
  INDIA_ZONE,
} from '../api/electricityMaps';
import { fetchOpenMeteoForecast } from '../api/openMeteo';
import { assembleSnapshot } from '../api/mapToSnapshot';

const REFRESH_INTERVAL_MS = 5 * 60 * 1000; // Electricity Maps updates ~every 5 min

export type DataSource = 'live' | 'simulation' | 'loading' | 'error';

export function useGridData() {
  const [data, setData] = useState<GridSnapshot>(() => buildSnapshot());
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isLive, setIsLive] = useState(true);
  const [source, setSource] = useState<DataSource>('loading');
  const [error, setError] = useState<string | null>(null);

  const fetchReal = useCallback(async () => {
    setSource('loading');
    setError(null);

    try {
      // Fetch Electricity Maps + Open-Meteo in parallel
      const [
        mix,
        carbon,
        historyRes,
        carbonHistoryRes,
        regionResults,
        openMeteo,
      ] = await Promise.all([
        fetchMixLatest(INDIA_ZONE),
        fetchCarbonLatest(INDIA_ZONE),
        fetchMixHistory(INDIA_ZONE),
        fetchCarbonHistory(INDIA_ZONE),
        fetchAllRegions(),
        fetchOpenMeteoForecast().catch(() => null), // never block on this
      ]);

      const snapshot = assembleSnapshot(
        mix,
        carbon,
        historyRes.history,
        carbonHistoryRes.history,
        regionResults,
        openMeteo,
      );

      setData(snapshot);
      setLastUpdated(new Date());
      setSource('live');
      setError(null);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.warn('[India Grid Monitor] API unavailable, falling back to simulation:', msg);
      setError(msg);
      setSource('simulation');

      const openMeteo = await fetchOpenMeteoForecast().catch(() => null);
      const sim = buildSnapshot();
      if (openMeteo) {
        sim.history24h = openMeteo.history;
        sim.forecast24h = openMeteo.forecast;
      }

      setData(sim);
      setLastUpdated(new Date());
    }
  }, []);

  const simulationTick = useCallback(() => {
    setData(buildSnapshot());
    setLastUpdated(new Date());
  }, []);

  useEffect(() => {
    fetchReal();
    if (!isLive) return;
    const emId = setInterval(fetchReal, REFRESH_INTERVAL_MS);
    return () => clearInterval(emId);
  }, [isLive, fetchReal]);

  useEffect(() => {
    if (!isLive || source === 'live' || source === 'loading') return;
    const simId = setInterval(simulationTick, 30_000);
    return () => clearInterval(simId);
  }, [isLive, source, simulationTick]);

  const refresh = useCallback(() => {
    fetchReal();
  }, [fetchReal]);

  return { data, lastUpdated, isLive, setIsLive, refresh, source, error };
}
