/**
 * Electricity Maps API client
 * Docs: https://app.electricitymaps.com/docs
 *
 * All values from the API are in MW — we convert to GW throughout.
 */

// /em-api is proxied to https://api.electricitymaps.com by:
//   dev  → vite.config.ts  server.proxy
//   prod → vercel.json     rewrites
// For other hosts, add an equivalent proxy rule.
//
// SECURITY: VITE_ELECTRICITY_MAPS_TOKEN is embedded in the client JS bundle
// and readable via DevTools. For a production key with significant quotas,
// move the proxy to a Vercel API route (api/em-proxy.ts) holding the token
// as a server-side env var (no VITE_ prefix) so it never reaches the browser.
const BASE = '/em-api/v3';

// India zone keys
export const INDIA_ZONE = 'IN';
export const REGIONAL_ZONES = {
  NR:  'IN-NO',
  WR:  'IN-WE',
  SR:  'IN-SO',
  ER:  'IN-EA',
  NER: 'IN-NE',
} as const;

// ── Raw API types ─────────────────────────────────────────────────────────

export interface EMPowerBreakdown {
  nuclear:           number | null;
  geothermal:        number | null;
  biomass:           number | null;
  coal:              number | null;
  wind:              number | null;
  solar:             number | null;
  hydro:             number | null;
  gas:               number | null;
  oil:               number | null;
  unknown:           number | null;
  'hydro discharge': number | null;
  'battery discharge': number | null;
}

export interface EMElectricityMixLatest {
  zone:                       string;
  datetime:                   string;
  updatedAt:                  string;
  powerConsumptionBreakdown:  EMPowerBreakdown;
  powerProductionBreakdown:   EMPowerBreakdown;
  fossilFreePercentage:       number;
  renewablePercentage:        number;
  powerConsumptionTotal:      number; // MW
  powerProductionTotal:       number; // MW
  isEstimated:                boolean;
}

export interface EMCarbonIntensityLatest {
  zone:            string;
  datetime:        string;
  carbonIntensity: number; // gCO2eq/kWh
  isEstimated:     boolean;
}

export interface EMHistoryPoint {
  zone:                       string;
  datetime:                   string;
  powerConsumptionBreakdown:  EMPowerBreakdown;
  powerProductionBreakdown:   EMPowerBreakdown;
  fossilFreePercentage:       number;
  renewablePercentage:        number;
  powerConsumptionTotal:      number; // MW
  powerProductionTotal:       number; // MW
  isEstimated:                boolean;
}

export interface EMCarbonHistoryPoint {
  zone:            string;
  datetime:        string;
  carbonIntensity: number;
  isEstimated:     boolean;
}

// ── Regional zone response (different shape from national IN zone) ─────────
// e.g. /electricity-mix/latest?zone=IN-NO returns:
// { zone, unit:"MW", data: [{ datetime, mix: { coal, wind, solar, ... } }] }

export interface EMRegionalMix {
  nuclear:           number;
  geothermal:        number;
  biomass:           number;
  coal:              number;
  wind:              number;
  solar:             number;
  hydro:             number;
  gas:               number;
  oil:               number;
  unknown:           number;
  'hydro discharge': number;
  'battery discharge': number;
}

export interface EMRegionalMixPoint {
  datetime:         string;
  updatedAt:        string;
  isEstimated:      boolean;
  estimationMethod: string;
  mix:              EMRegionalMix;
}

export interface EMRegionalResponse {
  zone:                string;
  temporalGranularity: string;
  unit:                string; // "MW"
  data:                EMRegionalMixPoint[];
  _disclaimer?:        string;
}

// ── Fetch helpers ─────────────────────────────────────────────────────────

function getToken(): string {
  const token = import.meta.env.VITE_ELECTRICITY_MAPS_TOKEN as string | undefined;
  if (!token) throw new Error('VITE_ELECTRICITY_MAPS_TOKEN is not set in .env');
  return token;
}

async function emFetch<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'auth-token': getToken() },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Electricity Maps API error ${res.status}: ${body}`);
  }
  return res.json() as Promise<T>;
}

// ── Public API functions ──────────────────────────────────────────────────

/** Live generation mix for a zone */
export async function fetchMixLatest(zone: string): Promise<EMElectricityMixLatest> {
  return emFetch<EMElectricityMixLatest>(`/electricity-mix/latest?zone=${zone}`);
}

/** 24-hour history of generation mix for a zone */
export async function fetchMixHistory(zone: string): Promise<{ history: EMHistoryPoint[] }> {
  return emFetch<{ history: EMHistoryPoint[] }>(`/electricity-mix/history?zone=${zone}`);
}

/** Live carbon intensity for a zone */
export async function fetchCarbonLatest(zone: string): Promise<EMCarbonIntensityLatest> {
  return emFetch<EMCarbonIntensityLatest>(`/carbon-intensity/latest?zone=${zone}`);
}

/** 24-hour history of carbon intensity for a zone */
export async function fetchCarbonHistory(zone: string): Promise<{ history: EMCarbonHistoryPoint[] }> {
  return emFetch<{ history: EMCarbonHistoryPoint[] }>(`/carbon-intensity/history?zone=${zone}`);
}

/** Fetch live mix for a regional zone (IN-NO, IN-WE, etc.) */
export async function fetchRegionalMixLatest(zone: string): Promise<EMRegionalResponse> {
  return emFetch<EMRegionalResponse>(`/electricity-mix/latest?zone=${zone}`);
}

/** Fetch live mix for all 5 Indian regions in parallel */
export async function fetchAllRegions() {
  return Promise.allSettled(
    Object.entries(REGIONAL_ZONES).map(async ([id, zone]) => ({
      id,
      zone,
      data: await fetchRegionalMixLatest(zone),
    }))
  );
}
