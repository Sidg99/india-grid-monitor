/**
 * Open-Meteo API client — completely free, no API key required.
 * https://open-meteo.com/
 *
 * We query a central India location (22.5°N, 82.5°E) for:
 *  - shortwave_radiation  (W/m²)  → estimate all-India solar generation
 *  - wind_speed_100m      (m/s)   → estimate all-India wind generation
 *
 * Scaling approach:
 *   Solar: India ~100 GW installed. At peak irradiance (1000 W/m²) ≈ 65 GW generates.
 *          solar_gw = (radiation / 1000) * 65
 *
 *   Wind:  India ~47 GW installed. Simplified power curve — cut-in 3 m/s, rated 12 m/s.
 *          cf = clamp((speed - 3) / 9, 0, 1) * 0.35
 *          wind_gw = 47 * cf
 */

import { ForecastPoint } from '../types';

const OPEN_METEO_URL =
  'https://api.open-meteo.com/v1/forecast' +
  '?latitude=22.5&longitude=82.5' +
  '&hourly=shortwave_radiation,wind_speed_100m' +
  '&timezone=Asia%2FKolkata' +
  '&past_days=1' +
  '&forecast_days=2' +
  '&wind_speed_unit=ms';

const SOLAR_INSTALLED_GW = 100;
const SOLAR_PEAK_FACTOR   = 0.65;   // fraction of installed that generates at 1000 W/m²

const WIND_INSTALLED_GW   = 47;
const WIND_MAX_CF         = 0.35;   // max capacity factor at rated speed
const WIND_CUT_IN_MS      = 3;      // m/s
const WIND_RATED_MS       = 12;     // m/s

function toSolarGW(radiationWm2: number): number {
  return Math.round((radiationWm2 / 1000) * SOLAR_INSTALLED_GW * SOLAR_PEAK_FACTOR * 10) / 10;
}

function toWindGW(speedMs: number): number {
  const cf = Math.max(0, Math.min((speedMs - WIND_CUT_IN_MS) / (WIND_RATED_MS - WIND_CUT_IN_MS), 1)) * WIND_MAX_CF;
  return Math.round(WIND_INSTALLED_GW * cf * 10) / 10;
}

interface OpenMeteoResponse {
  hourly: {
    time:                string[];
    shortwave_radiation: (number | null)[];
    wind_speed_100m:     (number | null)[];
  };
}

export interface OpenMeteoForecast {
  history: ForecastPoint[];   // past ~24 h (actual observed)
  forecast: ForecastPoint[];  // next ~24 h
}

export async function fetchOpenMeteoForecast(): Promise<OpenMeteoForecast> {
  const res = await fetch(OPEN_METEO_URL);
  if (!res.ok) throw new Error(`Open-Meteo error ${res.status}`);

  const json: OpenMeteoResponse = await res.json();
  const { time, shortwave_radiation, wind_speed_100m } = json.hourly;

  const now = Date.now();
  const history: ForecastPoint[] = [];
  const forecast: ForecastPoint[] = [];

  for (let i = 0; i < time.length; i++) {
    const ts  = new Date(time[i]).getTime();
    const rad = shortwave_radiation[i] ?? 0;
    const spd = wind_speed_100m[i]     ?? 0;

    // HH:mm label in IST (already in Asia/Kolkata due to timezone param)
    const d  = new Date(time[i]);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');

    const point: ForecastPoint = {
      time:     `${hh}:${mm}`,
      timestamp: ts,
      solarGW:  toSolarGW(rad),
      windGW:   toWindGW(spd),
      demandGW: 0, // demand not provided by Open-Meteo
    };

    if (ts <= now) {
      history.push(point);
    } else {
      forecast.push(point);
    }
  }

  return { history, forecast };
}
