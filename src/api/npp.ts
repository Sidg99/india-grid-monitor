import { ForecastPoint, FuelType, GenerationSource, GridSnapshot } from '../types';
import { utcToISTHHMM } from '../utils/time';

const NPP_BASE = '/npp-api';
const MW_TO_GW = 0.001;

interface NppRow {
  updated_on: number;
  name_of_data: string;
  value_of_data: number;
}

const FUEL_MAP: Record<string, FuelType> = {
  'THERMAL GENERATION': 'coal',
  'GAS GENERATION': 'gas',
  'NUCLEAR GENERATION': 'nuclear',
  'HYDRO GENERATION': 'hydro',
  'SOLAR GENERATION': 'solar',
  'WIND GENERATION': 'wind',
};

const LABELS: Record<FuelType, string> = {
  coal: 'Coal',
  gas: 'Gas',
  nuclear: 'Nuclear',
  hydro: 'Hydro',
  solar: 'Solar',
  wind: 'Wind',
  biomass: 'Biomass',
  small_hydro: 'Small Hydro',
  other: 'Other',
};

const COLORS: Record<FuelType, string> = {
  coal: '#6b7280',
  gas: '#f59e0b',
  nuclear: '#8b5cf6',
  hydro: '#3b82f6',
  solar: '#f97316',
  wind: '#22c55e',
  biomass: '#84cc16',
  small_hydro: '#06b6d4',
  other: '#94a3b8',
};

const RENEWABLE: Record<FuelType, boolean> = {
  coal: false,
  gas: false,
  nuclear: false,
  hydro: true,
  solar: true,
  wind: true,
  biomass: true,
  small_hydro: true,
  other: false,
};

async function fetchNppJson(path: string): Promise<NppRow[]> {
  const res = await fetch(`${NPP_BASE}${path}`);
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`NPP API error ${res.status}: ${body}`);
  }
  return res.json() as Promise<NppRow[]>;
}

function getISTDateString(date: Date): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

function toGenerationSources(latestGenerationMw: Partial<Record<FuelType, number>>): GenerationSource[] {
  return (Object.entries(latestGenerationMw) as [FuelType, number][])
    .filter(([, mw]) => typeof mw === 'number' && mw > 0)
    .map(([fuel, mw]) => ({
      fuel,
      label: LABELS[fuel],
      generationGW: Math.round(mw * MW_TO_GW * 10) / 10,
      installedGW: 0,
      color: COLORS[fuel],
      carbonIntensity: 0,
      isRenewable: RENEWABLE[fuel],
    }))
    .sort((a, b) => b.generationGW - a.generationGW);
}

export async function fetchNppSnapshot(date = new Date()): Promise<GridSnapshot> {
  const dateStr = getISTDateString(date);

  const [demandRows, generationRows] = await Promise.all([
    fetchNppJson(`/demandmet1chartdata?date=${dateStr}`),
    fetchNppJson(`/demandmet2chartdata?date=${dateStr}`),
  ]);

  if (!demandRows.length || !generationRows.length) {
    throw new Error('NPP returned empty demand/generation arrays');
  }

  const demandByTs = new Map<number, number>();
  for (const row of demandRows) {
    if (typeof row.updated_on !== 'number' || typeof row.value_of_data !== 'number') continue;
    demandByTs.set(row.updated_on, row.value_of_data);
  }

  const generationByTs = new Map<number, Partial<Record<FuelType, number>>>();
  for (const row of generationRows) {
    const fuel = FUEL_MAP[row.name_of_data];
    if (!fuel || typeof row.updated_on !== 'number' || typeof row.value_of_data !== 'number') continue;
    const bucket = generationByTs.get(row.updated_on) ?? {};
    bucket[fuel] = row.value_of_data;
    generationByTs.set(row.updated_on, bucket);
  }

  const allTs = Array.from(new Set([...demandByTs.keys(), ...generationByTs.keys()])).sort((a, b) => a - b);
  if (!allTs.length) throw new Error('NPP produced no usable timestamps');

  const latestTs = allTs[allTs.length - 1];
  const latestDemandMw = demandByTs.get(latestTs) ?? 0;
  const latestGeneration = generationByTs.get(latestTs) ?? {};

  const sources = toGenerationSources(latestGeneration);
  const totalGenerationGW = sources.reduce((s, x) => s + x.generationGW, 0);
  const totalDemandGW = Math.round(latestDemandMw * MW_TO_GW * 10) / 10;

  const renewableGeneration = sources.filter(s => s.isRenewable).reduce((s, x) => s + x.generationGW, 0);
  const renewablePercent = totalGenerationGW > 0 ? Math.round((renewableGeneration / totalGenerationGW) * 100) : 0;

  const historySeries: ForecastPoint[] = allTs.map((ts) => {
    const demandGW = (demandByTs.get(ts) ?? 0) * MW_TO_GW;
    const mix = generationByTs.get(ts) ?? {};
    return {
      time: utcToISTHHMM(ts),
      timestamp: ts,
      solarGW: Math.round(((mix.solar ?? 0) * MW_TO_GW) * 10) / 10,
      windGW: Math.round(((mix.wind ?? 0) * MW_TO_GW) * 10) / 10,
      demandGW: Math.round(demandGW * 10) / 10,
    };
  });

  const history24h = historySeries.slice(-48);
  return {
    timestamp: new Date(latestTs),
    totalDemandGW,
    totalGenerationGW: Math.round(totalGenerationGW * 10) / 10,
    surplusGW: Math.round((totalGenerationGW - totalDemandGW) * 100) / 100,
    carbonIntensity: 0,
    renewablePercent,
    sources,
    regions: [],
    history24h,
    forecast24h: [],
  };
}
