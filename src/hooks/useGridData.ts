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

const REFRESH_INTERVAL_MS  = 5 * 60 * 1000;   // Electricity Maps updates ~every 5 min
const OPENMETEO_REFRESH_MS = 60 * 60 * 1000;  // Open-Meteo updates every hour

export type DataSource = 'live' | 'simulation' | 'loading' | 'error';

export function useGridData() {
  const [data,        setData]        = useState<GridSnapshot>(() => buildSnapshot());
  const [lastUpdated, setLastUpdated] = useState<Date>(new Date());
  const [isLive,      setIsLive]      = useState(true);
  const [source,      setSource]      = useState<DataSource>('loading');
  const [error,       setError]       = useState<string | null>(null);

  const hasToken = !!(import.meta.env.VITE_ELECTRICITY_MAPS_TOKEN as string | undefined);

  const fetchReal = useCallback(async () => {
    if (!hasToken) {
      setSource('simulation');
      // Still fetch Open-Meteo for forecast even without EM token
      const openMeteo = await fetchOpenMeteoForecast().catch(() => null);
      const sim = buildSnapshot();
      if (openMeteo) {
        sim.history24h  = openMeteo.history;
        sim.forecast24h = openMeteo.forecast;
      }
      setData(sim);
      setLastUpdated(new Date());
      return;
    }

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
      console.error('[India Grid Monitor] API error, falling back to simulation:', msg);
      setError(msg);
      setSource('error');
      setData(buildSnapshot());
      setLastUpdated(new Date());
    }
  }, [hasToken]);

  const simulationTick = useCallback(() => {
    setData(buildSnapshot());
    setLastUpdated(new Date());
  }, []);

  useEffect(() => {
    fetchReal();
    if (!isLive) return;

    if (hasToken) {
      const emId = setInterval(fetchReal, REFRESH_INTERVAL_MS);
      return () => clearInterval(emId);
    } else {
      // No EM token — animate simulation every 30 s, refresh Open-Meteo hourly
      const simId    = setInterval(simulationTick, 30_000);
      const meteoId  = setInterval(fetchReal, OPENMETEO_REFRESH_MS);
      return () => { clearInterval(simId); clearInterval(meteoId); };
    }
  }, [isLive, hasToken, fetchReal, simulationTick]);

  const refresh = useCallback(() => {
    fetchReal();
  }, [fetchReal]);

  return { data, lastUpdated, isLive, setIsLive, refresh, source, error, hasToken };
}
