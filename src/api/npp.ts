import { ForecastPoint, FuelType, GenerationSource, GridSnapshot } from '../types';
import { utcToISTHHMM } from '../utils/time';

const NPP_BASE = '/npp-api';
const MW_TO_GW = 0.001;
const STATE_FETCH_CONCURRENCY = 8;

interface NppRow {
  updated_on: number;
  name_of_data: string;
  value_of_data: number;
}

interface NppStateListItem {
  state_id: number;
  state_name: string;
  is_active: boolean;
}

interface NppZoneListItem {
  zone_id: number;
  zone_name: string;
  is_active: boolean;
}

interface NppStationDetail {
  station_id?: number | null;
  station_name?: string | null;
  state_name?: string | null;
  state_id: number | null;
  zone_name?: string | null;
  zone_id: number | null;
  generating_type_name?: string | null;
  org_short_name?: string | null;
  unit_installed_capacity?: number | null;
  unit_monitered_capacity?: number | null;
}

interface NppOperationalSummary {
  reporting_date: number | null;
  installed_capacity: number | null;
  monitored_capacity: number | null;
  under_maintenance_capacity: number | null;
  online_capacity: number | null;
  shutdown_capacity: number | null;
  unscheduled_capacity: number | null;
}

interface NppInstalledCapacityBreakdown {
  installed_capacity_res: number | null;
}

interface NppOperationalPayload {
  monthlyAllIndiaGen: NppOperationalSummary | null;
  installed_Capacity: NppInstalledCapacityBreakdown | null;
}

interface NppBMapPayload {
  stateList: NppStateListItem[] | null;
  zoneList: NppZoneListItem[] | null;
  station_details: NppStationDetail[] | null;
}

export interface NppOperationalMetrics {
  installedGW: number | null;
  monitoredGW: number | null;
  onlineGW: number | null;
  underMaintenanceGW: number | null;
  shutdownGW: number | null;
  unscheduledGW: number | null;
  renewableInstalledPercent: number | null;
}

export interface NppRegionOperationalRow {
  zoneId: number;
  zoneName: string;
  rldc: string;
  reportingDate: Date | null;
  metrics: NppOperationalMetrics;
}

export interface NppStateOperationalRow {
  stateId: number;
  stateName: string;
  zoneId: number;
  zoneName: string;
  rldc: string;
  sldc: string;
  reportingDate: Date | null;
  metrics: NppOperationalMetrics;
}

export interface NppOperationsSnapshot {
  timestamp: Date;
  regions: NppRegionOperationalRow[];
  states: NppStateOperationalRow[];
  plants: NppPlantOperationalRow[];
}

export interface NppPlantOperationalRow {
  stationId: number | null;
  stationName: string;
  organization: string;
  stateId: number | null;
  stateName: string;
  zoneId: number | null;
  zoneName: string;
  rldc: string;
  fuelType: string;
  installedGW: number | null;
  monitoredGW: number | null;
  monitoringGapGW: number | null;
  monitoringPercent: number | null;
}

const RLDC_BY_ZONE_ID: Record<number, string> = {
  100001: 'NRLDC',
  100002: 'WRLDC',
  100003: 'SRLDC',
  100004: 'ERLDC',
  100005: 'NERLDC',
  100006: 'NRLDC',
};

// Fallback mapping used when a state has no station-zone entry in getBMapData.
const STATE_ZONE_FALLBACK: Record<number, number> = {
  1: 100001,
  2: 100001,
  3: 100001,
  4: 100001,
  5: 100001,
  6: 100001,
  7: 100001,
  8: 100001,
  9: 100001,
  10: 100004,
  11: 100004,
  12: 100005,
  13: 100005,
  14: 100005,
  15: 100005,
  16: 100005,
  17: 100005,
  18: 100005,
  19: 100004,
  20: 100004,
  21: 100004,
  22: 100002,
  23: 100002,
  24: 100002,
  25: 100002,
  26: 100002,
  27: 100002,
  28: 100003,
  29: 100003,
  30: 100002,
  31: 100003,
  32: 100003,
  33: 100003,
  34: 100003,
  35: 100003,
  36: 100003,
  37: 100003,
  38: 100001,
  39: 100002,
};
const MAX_PLANT_ROWS = 150;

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

async function fetchNppJson<T>(path: string): Promise<T> {
  const res = await fetch(`${NPP_BASE}${path}`);
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`NPP API error ${res.status}: ${body}`);
  }
  return res.json() as Promise<T>;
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

function safeNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function toGW(valueMw: number | null): number | null {
  if (valueMw === null) return null;
  return Math.round(valueMw * MW_TO_GW * 100) / 100;
}

function toPercent(numerator: number | null, denominator: number | null): number | null {
  if (numerator === null || denominator === null || denominator <= 0) return null;
  return Math.round((numerator / denominator) * 1000) / 10;
}

function toReportingDate(epochMs: number | null): Date | null {
  return typeof epochMs === 'number' && Number.isFinite(epochMs) ? new Date(epochMs) : null;
}

function safeText(value: unknown, fallback = 'Unknown'): string {
  if (typeof value !== 'string') return fallback;
  const clean = value.trim();
  return clean.length ? clean : fallback;
}

function parseOperationalMetrics(payload: NppOperationalPayload): NppOperationalMetrics {
  const monthly = payload.monthlyAllIndiaGen;
  const installedMw = safeNumber(monthly?.installed_capacity);
  const renewableInstalledMw = safeNumber(payload.installed_Capacity?.installed_capacity_res);

  return {
    installedGW: toGW(installedMw),
    monitoredGW: toGW(safeNumber(monthly?.monitored_capacity)),
    onlineGW: toGW(safeNumber(monthly?.online_capacity)),
    underMaintenanceGW: toGW(safeNumber(monthly?.under_maintenance_capacity)),
    shutdownGW: toGW(safeNumber(monthly?.shutdown_capacity)),
    unscheduledGW: toGW(safeNumber(monthly?.unscheduled_capacity)),
    renewableInstalledPercent: toPercent(renewableInstalledMw, installedMw),
  };
}

function inferZoneByState(stations: NppStationDetail[]): Map<number, number> {
  const countsByState = new Map<number, Map<number, number>>();
  for (const station of stations) {
    const stateId = safeNumber(station.state_id);
    const zoneId = safeNumber(station.zone_id);
    if (stateId === null || zoneId === null) continue;
    const perState = countsByState.get(stateId) ?? new Map<number, number>();
    perState.set(zoneId, (perState.get(zoneId) ?? 0) + 1);
    countsByState.set(stateId, perState);
  }

  const inferred = new Map<number, number>();
  for (const [stateId, zoneCounts] of countsByState.entries()) {
    const winner = Array.from(zoneCounts.entries()).sort((a, b) => b[1] - a[1])[0];
    if (winner) inferred.set(stateId, winner[0]);
  }
  return inferred;
}

function getZoneName(zoneId: number, zoneLookup: Map<number, string>): string {
  return zoneLookup.get(zoneId) ?? `Zone ${zoneId}`;
}

function getRldc(zoneId: number): string {
  return RLDC_BY_ZONE_ID[zoneId] ?? 'RLDC';
}

function resolveStateZone(stateId: number, inferredZones: Map<number, number>): number | null {
  if (inferredZones.has(stateId)) return inferredZones.get(stateId) ?? null;
  return STATE_ZONE_FALLBACK[stateId] ?? null;
}

async function mapWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  mapper: (item: T) => Promise<R>,
): Promise<R[]> {
  if (!items.length) return [];

  const results = new Array<R>(items.length);
  let index = 0;
  const workers = Array.from({ length: Math.min(concurrency, items.length) }, async () => {
    while (true) {
      const current = index;
      index += 1;
      if (current >= items.length) break;
      results[current] = await mapper(items[current]);
    }
  });
  await Promise.all(workers);
  return results;
}

function parsePlantRows(stations: NppStationDetail[], zoneLookup: Map<number, string>): NppPlantOperationalRow[] {
  return stations
    .map((station): NppPlantOperationalRow | null => {
      const installedMw = safeNumber(station.unit_installed_capacity);
      const monitoredMw = safeNumber(station.unit_monitered_capacity);
      if (installedMw === null && monitoredMw === null) return null;

      const zoneId = safeNumber(station.zone_id);
      const zoneNameFromLookup = zoneId === null ? null : zoneLookup.get(zoneId) ?? null;
      const zoneName = zoneNameFromLookup ?? safeText(station.zone_name);
      const gapMw = installedMw !== null && monitoredMw !== null ? Math.max(installedMw - monitoredMw, 0) : null;

      return {
        stationId: safeNumber(station.station_id),
        stationName: safeText(station.station_name),
        organization: safeText(station.org_short_name),
        stateId: safeNumber(station.state_id),
        stateName: safeText(station.state_name),
        zoneId,
        zoneName,
        rldc: zoneId === null ? 'RLDC' : getRldc(zoneId),
        fuelType: safeText(station.generating_type_name),
        installedGW: toGW(installedMw),
        monitoredGW: toGW(monitoredMw),
        monitoringGapGW: toGW(gapMw),
        monitoringPercent: toPercent(monitoredMw, installedMw),
      };
    })
    .filter((row): row is NppPlantOperationalRow => row !== null)
    .sort(
      (a, b) =>
        (b.monitoringGapGW ?? -1) - (a.monitoringGapGW ?? -1) ||
        (b.installedGW ?? 0) - (a.installedGW ?? 0),
    )
    .slice(0, MAX_PLANT_ROWS);
}

export async function fetchNppOperationsSnapshot(): Promise<NppOperationsSnapshot> {
  const seed = await fetchNppJson<NppBMapPayload>('/getBMapData?ID=IND');
  const zones = (seed.zoneList ?? []).filter((z) => z?.zone_id && z?.zone_name);
  const zoneLookup = new Map<number, string>(zones.map((z) => [z.zone_id, z.zone_name]));

  const regionSettled = await Promise.allSettled(
    zones.map(async (zone): Promise<NppRegionOperationalRow> => {
      const payload = await fetchNppJson<NppOperationalPayload>(`/getAllStateWithZone?zoneId=${zone.zone_id}`);
      return {
        zoneId: zone.zone_id,
        zoneName: zone.zone_name,
        rldc: getRldc(zone.zone_id),
        reportingDate: toReportingDate(safeNumber(payload.monthlyAllIndiaGen?.reporting_date)),
        metrics: parseOperationalMetrics(payload),
      };
    }),
  );

  const regions = regionSettled
    .filter((row): row is PromiseFulfilledResult<NppRegionOperationalRow> => row.status === 'fulfilled')
    .map((row) => row.value)
    .sort((a, b) => a.zoneName.localeCompare(b.zoneName));

  const statesRaw = (seed.stateList ?? [])
    .filter((s) => s && s.is_active && s.state_id > 0 && s.state_name && s.state_name.trim().length > 0)
    .map((s) => ({ stateId: s.state_id, stateName: s.state_name.trim() }));

  const uniqueStateMap = new Map<number, string>();
  for (const state of statesRaw) {
    if (!uniqueStateMap.has(state.stateId)) uniqueStateMap.set(state.stateId, state.stateName);
  }

  const inferredZones = inferZoneByState(seed.station_details ?? []);
  const statesWithZones = Array.from(uniqueStateMap.entries())
    .map(([stateId, stateName]) => {
      const zoneId = resolveStateZone(stateId, inferredZones);
      if (!zoneId) return null;
      return { stateId, stateName, zoneId };
    })
    .filter((row): row is { stateId: number; stateName: string; zoneId: number } => row !== null);

  const stateRows = await mapWithConcurrency(
    statesWithZones,
    STATE_FETCH_CONCURRENCY,
    async ({ stateId, stateName, zoneId }): Promise<NppStateOperationalRow | null> => {
      try {
        const payload = await fetchNppJson<NppOperationalPayload>(
          `/getStateCpt?stateId=${stateId}&zoneId=${zoneId}`,
        );
        if (!payload.monthlyAllIndiaGen) return null;

        return {
          stateId,
          stateName,
          zoneId,
          zoneName: getZoneName(zoneId, zoneLookup),
          rldc: getRldc(zoneId),
          sldc: `${stateName} SLDC`,
          reportingDate: toReportingDate(safeNumber(payload.monthlyAllIndiaGen.reporting_date)),
          metrics: parseOperationalMetrics(payload),
        };
      } catch {
        return null;
      }
    },
  );

  const states = stateRows
    .filter((row): row is NppStateOperationalRow => row !== null)
    .sort((a, b) => a.zoneName.localeCompare(b.zoneName) || a.stateName.localeCompare(b.stateName));

  const plants = parsePlantRows(seed.station_details ?? [], zoneLookup);

  return {
    timestamp: new Date(),
    regions,
    states,
    plants,
  };
}

export async function fetchNppSnapshot(date = new Date()): Promise<GridSnapshot> {
  const dateStr = getISTDateString(date);

  const [demandRows, generationRows] = await Promise.all([
    fetchNppJson<NppRow[]>(`/demandmet1chartdata?date=${dateStr}`),
    fetchNppJson<NppRow[]>(`/demandmet2chartdata?date=${dateStr}`),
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
