/**
 * Maps Electricity Maps API responses → our internal GridSnapshot type.
 *
 * The Electricity Maps API returns values in MW; we convert to GW.
 * All fields are treated as potentially null/undefined (sandbox returns many nulls).
 */

import {
  EMElectricityMixLatest,
  EMCarbonIntensityLatest,
  EMHistoryPoint,
  EMCarbonHistoryPoint,
  EMRegionalResponse,
  REGIONAL_ZONES,
} from './electricityMaps';
import { OpenMeteoForecast } from './openMeteo';
import {
  GridSnapshot,
  GenerationSource,
  RegionData,
  ForecastPoint,
  FuelType,
} from '../types';
import { buildSnapshot } from '../data/gridSimulator';
import { utcToISTHHMM } from '../utils/time';

const MW_TO_GW = 0.001;

const EM_TO_FUEL: Record<string, FuelType> = {
  coal:              'coal',
  gas:               'gas',
  nuclear:           'nuclear',
  hydro:             'hydro',
  'hydro discharge': 'hydro',
  solar:             'solar',
  wind:              'wind',
  biomass:           'biomass',
  geothermal:        'other',
  oil:               'gas',
  unknown:           'other',
  'battery discharge': 'other',
};

const LABELS: Record<FuelType, string> = {
  coal: 'Coal', gas: 'Gas', nuclear: 'Nuclear', hydro: 'Hydro',
  solar: 'Solar', wind: 'Wind', biomass: 'Biomass',
  small_hydro: 'Small Hydro', other: 'Other',
};

const COLORS: Record<FuelType, string> = {
  coal: '#6b7280', gas: '#f59e0b', nuclear: '#8b5cf6', hydro: '#3b82f6',
  solar: '#f97316', wind: '#22c55e', biomass: '#84cc16',
  small_hydro: '#06b6d4', other: '#94a3b8',
};

const CARBON: Record<FuelType, number> = {
  coal: 820, gas: 490, nuclear: 12, hydro: 24, solar: 41,
  wind: 11, biomass: 230, small_hydro: 24, other: 200,
};

const INSTALLED: Record<FuelType, number> = {
  coal: 215, gas: 25, nuclear: 7.5, hydro: 47, solar: 100,
  wind: 47, biomass: 10.6, small_hydro: 5, other: 3,
};

const RENEWABLE: Record<FuelType, boolean> = {
  coal: false, gas: false, nuclear: false,
  hydro: true, solar: true, wind: true,
  biomass: true, small_hydro: true, other: false,
};

const REGION_META: Record<string, { name: string; shortName: string; color: string; states: string[] }> = {
  NR:  { name: 'Northern Region',      shortName: 'NR',  color: '#3b82f6',
         states: ['Delhi','UP','Rajasthan','Punjab','Haryana','HP','J&K','Uttarakhand'] },
  WR:  { name: 'Western Region',       shortName: 'WR',  color: '#f59e0b',
         states: ['Maharashtra','Gujarat','MP','Chhattisgarh','Goa'] },
  SR:  { name: 'Southern Region',      shortName: 'SR',  color: '#22c55e',
         states: ['Karnataka','Tamil Nadu','Andhra Pradesh','Telangana','Kerala'] },
  ER:  { name: 'Eastern Region',       shortName: 'ER',  color: '#f97316',
         states: ['West Bengal','Bihar','Jharkhand','Odisha','Sikkim'] },
  NER: { name: 'North-Eastern Region', shortName: 'NER', color: '#8b5cf6',
         states: ['Assam','Meghalaya','Manipur','Mizoram','Nagaland','Tripura','Arunachal'] },
};

/**
 * Collapse an EM power breakdown (in MW) into our GenerationSource array (in GW).
 * Tries production first, falls back to consumption, returns [] if both null.
 */
function breakdownToSources(
  production: EMElectricityMixLatest['powerProductionBreakdown'] | null | undefined,
  consumption: EMElectricityMixLatest['powerConsumptionBreakdown'] | null | undefined,
): GenerationSource[] {
  // Use whichever breakdown is non-null
  const breakdown = production ?? consumption;
  if (!breakdown) return [];

  const totals: Partial<Record<FuelType, number>> = {};

  for (const [emKey, mw] of Object.entries(breakdown)) {
    if (mw == null || mw <= 0) continue;
    const fuel = EM_TO_FUEL[emKey] ?? 'other';
    totals[fuel] = (totals[fuel] ?? 0) + (mw as number) * MW_TO_GW;
  }

  return (Object.entries(totals) as [FuelType, number][])
    .filter(([, gw]) => gw > 0)
    .map(([fuel, gw]) => ({
      fuel,
      label:           LABELS[fuel],
      generationGW:    Math.round(gw * 10) / 10,
      installedGW:     INSTALLED[fuel] ?? 0,
      color:           COLORS[fuel],
      carbonIntensity: CARBON[fuel],
      isRenewable:     RENEWABLE[fuel],
    }))
    .sort((a, b) => b.generationGW - a.generationGW);
}

/** Convert an EM history array to our ForecastPoint array, all times in IST */
function historyToPoints(history: EMHistoryPoint[]): ForecastPoint[] {
  return history
    .filter(h => h && h.datetime)
    .map(h => {
      // EM timestamps are UTC ("...Z") — convert to IST for display
      const utcMs   = new Date(h.datetime).getTime();
      const prod    = h.powerProductionBreakdown ?? h.powerConsumptionBreakdown;
      const solarMW = prod?.solar  ?? 0;
      const windMW  = prod?.wind   ?? 0;
      const demandMW = h.powerConsumptionTotal ?? h.powerProductionTotal ?? 0;
      return {
        time:      utcToISTHHMM(utcMs),
        timestamp: utcMs,
        solarGW:   Math.round((solarMW  as number) * MW_TO_GW * 10) / 10,
        windGW:    Math.round((windMW   as number) * MW_TO_GW * 10) / 10,
        demandGW:  Math.round((demandMW as number) * MW_TO_GW * 10) / 10,
      };
    });
}

function getNearestDemandGW(
  targetUtcMs: number,
  emHistory: ForecastPoint[],
): number | null {
  if (!emHistory.length) return null;
  let best: ForecastPoint | null = null;
  let bestDelta = Number.POSITIVE_INFINITY;

  for (const point of emHistory) {
    const delta = Math.abs(point.timestamp - targetUtcMs);
    if (delta < bestDelta) {
      best = point;
      bestDelta = delta;
    }
  }

  // Open-Meteo points are hourly; allow up to ~90 min mismatch before rejecting.
  return bestDelta <= 90 * 60 * 1000 ? best!.demandGW : null;
}

const RENEWABLE_FUELS = new Set(['hydro', 'solar', 'wind', 'biomass', 'geothermal', 'hydro discharge']);

/** Build regional rows from per-zone results, falling back to simulation for failed zones */
function buildRegions(
  regionResults: PromiseSettledResult<{ id: string; zone: string; data: EMRegionalResponse }>[],
  fallbackRegions: RegionData[],
): RegionData[] {
  return regionResults.map((result, i) => {
    const meta = Object.values(REGION_META)[i];
    const id   = Object.keys(REGIONAL_ZONES)[i];
    const zone = Object.values(REGIONAL_ZONES)[i];

    if (result.status === 'rejected') {
      console.warn(`[India Grid] Regional zone ${zone} failed:`, result.reason);
      const fb = fallbackRegions.find(r => r.id === id) ?? fallbackRegions[i];
      return { ...fb, isSimulated: true };
    }

    const { data } = result.value;
    const point = data?.data?.[0];
    const mix   = point?.mix;

    if (!mix) {
      const fb = fallbackRegions.find(r => r.id === id) ?? fallbackRegions[i];
      return { ...fb, isSimulated: true };
    }

    // Sum all fuel values to get total generation in GW
    let totalMW     = 0;
    let renewableMW = 0;
    for (const [key, mw] of Object.entries(mix)) {
      if (typeof mw === 'number' && mw > 0) {
        totalMW += mw;
        if (RENEWABLE_FUELS.has(key)) renewableMW += mw;
      }
    }

    const generationGW    = totalMW * MW_TO_GW;
    const renewablePercent = totalMW > 0 ? Math.round((renewableMW / totalMW) * 100) : 0;

    if (generationGW === 0) {
      const fb = fallbackRegions.find(r => r.id === id) ?? fallbackRegions[i];
      return { ...fb, isSimulated: true };
    }

    // Regional API doesn't give us demand separately; use generation as a proxy
    const demandGW = generationGW;

    return {
      id,
      name:             meta.name,
      shortName:        meta.shortName,
      demandGW:         Math.round(demandGW * 10) / 10,
      generationGW:     Math.round(generationGW * 10) / 10,
      surplus:          0,
      renewablePercent,
      states:           meta.states,
      color:            meta.color,
      isSimulated:      false,
    };
  });
}

/**
 * Assemble a full GridSnapshot from Electricity Maps API responses.
 * Every field is null-safe; missing pieces fall back to simulation.
 * openMeteo (optional) replaces the solar/wind forecast with real weather data.
 */
export function assembleSnapshot(
  mix:           EMElectricityMixLatest,
  carbon:        EMCarbonIntensityLatest,
  history:       EMHistoryPoint[],
  _carbonHistory: EMCarbonHistoryPoint[],
  regionResults: PromiseSettledResult<{ id: string; zone: string; data: EMRegionalResponse }>[],
  openMeteo?:    OpenMeteoForecast | null,
): GridSnapshot {
  const fallback = buildSnapshot();

  const sources = breakdownToSources(
    mix?.powerProductionBreakdown,
    mix?.powerConsumptionBreakdown,
  );

  // If the API gave us no sources at all, use simulation sources
  const finalSources = sources.length > 0 ? sources : fallback.sources;

  const totalGenGW    = finalSources.reduce((s, x) => s + x.generationGW, 0);
  const totalDemandGW = ((mix?.powerConsumptionTotal ?? mix?.powerProductionTotal ?? 0)) * MW_TO_GW;
  const regions       = buildRegions(regionResults, fallback.regions);

  // Use Open-Meteo for solar/wind history+forecast if available, otherwise fall back
  const emHistory = (history?.length ?? 0) > 0 ? historyToPoints(history) : fallback.history24h;

  const history24h: ForecastPoint[] = openMeteo?.history.length
    ? openMeteo.history.map(p => ({
        ...p,
        // Keep EM demand data using nearest timestamp match to avoid HH:mm collisions across days.
        demandGW: getNearestDemandGW(p.timestamp, emHistory) ?? p.demandGW,
      }))
    : emHistory;

  const forecast24h: ForecastPoint[] = openMeteo?.forecast.length
    ? openMeteo.forecast.map(p => ({
        ...p,
        demandGW: 0,
      }))
    : history24h.map(p => ({ ...p, timestamp: p.timestamp + 24 * 60 * 60 * 1000 }));

  return {
    timestamp:         mix?.datetime ? new Date(mix.datetime) : new Date(),
    totalDemandGW:     Math.round((totalDemandGW || fallback.totalDemandGW) * 10) / 10,
    totalGenerationGW: Math.round(totalGenGW * 10) / 10,
    surplusGW:         Math.round((totalGenGW - (totalDemandGW || fallback.totalDemandGW)) * 100) / 100,
    carbonIntensity:   carbon?.carbonIntensity ?? fallback.carbonIntensity,
    renewablePercent:  mix?.renewablePercentage ?? fallback.renewablePercent,
    sources:           finalSources,
    regions,
    history24h,
    forecast24h,
  };
}
