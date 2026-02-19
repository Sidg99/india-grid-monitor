/**
 * India Grid Simulator
 *
 * Generates realistic data based on:
 * - India's actual installed capacity mix (CEA data, 2024-25)
 * - Typical daily demand curves for India
 * - Solar generation curve (daytime only)
 * - Wind patterns (stronger at night / early morning in many regions)
 * - Seasonal variation (simplified)
 */

import { GridSnapshot, GenerationSource, RegionData, ForecastPoint, FuelType } from '../types';

// ── Installed capacities (GW) — approximate CEA 2024-25 data ──────────────
const INSTALLED: Record<FuelType, number> = {
  coal:        215,
  gas:          25,
  nuclear:       7.5,
  hydro:        47,
  solar:        100,
  wind:          47,
  biomass:       10.6,
  small_hydro:    5,
  other:          3,
};

// Carbon intensity gCO2/kWh
const CARBON: Record<FuelType, number> = {
  coal:       820,
  gas:        490,
  nuclear:      12,
  hydro:        24,
  solar:        41,
  wind:         11,
  biomass:     230,
  small_hydro:  24,
  other:       200,
};

const COLORS: Record<FuelType, string> = {
  coal:        '#6b7280',
  gas:         '#f59e0b',
  nuclear:     '#8b5cf6',
  hydro:       '#3b82f6',
  solar:       '#f97316',
  wind:        '#22c55e',
  biomass:     '#84cc16',
  small_hydro: '#06b6d4',
  other:       '#94a3b8',
};

const LABELS: Record<FuelType, string> = {
  coal:        'Coal',
  gas:         'Gas',
  nuclear:     'Nuclear',
  hydro:       'Hydro',
  solar:       'Solar',
  wind:        'Wind',
  biomass:     'Biomass',
  small_hydro: 'Small Hydro',
  other:       'Other',
};

const RENEWABLE: Record<FuelType, boolean> = {
  coal: false, gas: false, nuclear: false,
  hydro: true, solar: true, wind: true,
  biomass: true, small_hydro: true, other: false,
};

/** Smooth noise — adds realistic fluctuation */
function jitter(value: number, maxPct: number): number {
  return value * (1 + (Math.random() - 0.5) * 2 * maxPct);
}

/** India demand curve: lower at night, morning peak ~09:00, evening peak ~21:00 */
function demandForHour(hour: number, minute: number): number {
  const t = hour + minute / 60;
  // Base 165 GW, morning ramp, afternoon plateau, sharp evening peak
  const base = 165;
  const morning = 25 * Math.exp(-0.5 * ((t - 9) / 2) ** 2);
  const evening = 40 * Math.exp(-0.5 * ((t - 21) / 2.5) ** 2);
  const nightDip = -20 * Math.exp(-0.5 * ((t - 3) / 2) ** 2);
  return Math.max(base + morning + evening + nightDip, 130);
}

/** Solar curve — bell curve centred at 13:00, zero outside 06:00–19:00 */
function solarForHour(hour: number, minute: number): number {
  const t = hour + minute / 60;
  if (t < 6 || t > 19) return 0;
  const maxSolar = 62; // ~62 GW peak generation at noon (of 100 GW installed)
  return Math.max(maxSolar * Math.exp(-0.5 * ((t - 13) / 3.2) ** 2), 0);
}

/** Wind — higher at night and early morning, lower midday */
function windForHour(hour: number, minute: number): number {
  const t = hour + minute / 60;
  const base = 15;
  const nightBoost = 8 * Math.cos((t / 24) * 2 * Math.PI);
  return Math.max(base + nightBoost, 5);
}

/** Hydro — relatively flat, slightly higher during peak demand */
function hydroForHour(hour: number, minute: number): number {
  const t = hour + minute / 60;
  const base = 28;
  const peaking = 6 * Math.exp(-0.5 * ((t - 21) / 3) ** 2)
               + 4 * Math.exp(-0.5 * ((t - 9) / 2) ** 2);
  return base + peaking;
}

export function buildSnapshot(now: Date = new Date()): GridSnapshot {
  const h = now.getHours();
  const m = now.getMinutes();

  const demandGW  = jitter(demandForHour(h, m), 0.01);
  const solarGW   = jitter(solarForHour(h, m), 0.05);
  const windGW    = jitter(windForHour(h, m), 0.08);
  const hydroGW   = jitter(hydroForHour(h, m), 0.04);

  // Coal fills the gap after renewables + nuclear + gas
  const nuclear   = jitter(5.5, 0.01);
  const gasGW     = jitter(6.5, 0.06);
  const biomassGW = jitter(4.2, 0.05);
  const smHydroGW = jitter(2.5, 0.04);

  // Coal = residual load balancer
  const nonCoal = solarGW + windGW + hydroGW + nuclear + gasGW + biomassGW + smHydroGW;
  const coalGW  = Math.max(jitter(demandGW - nonCoal + 2, 0.02), 80); // floor ~80 GW

  const totalGenGW = coalGW + gasGW + nuclear + hydroGW + solarGW + windGW + biomassGW + smHydroGW;
  const surplusGW  = totalGenGW - demandGW;

  const sources: GenerationSource[] = (
    [
      { fuel: 'coal'        as FuelType, gen: coalGW     },
      { fuel: 'hydro'       as FuelType, gen: hydroGW    },
      { fuel: 'solar'       as FuelType, gen: solarGW    },
      { fuel: 'wind'        as FuelType, gen: windGW     },
      { fuel: 'gas'         as FuelType, gen: gasGW      },
      { fuel: 'nuclear'     as FuelType, gen: nuclear    },
      { fuel: 'biomass'     as FuelType, gen: biomassGW  },
      { fuel: 'small_hydro' as FuelType, gen: smHydroGW  },
    ] as { fuel: FuelType; gen: number }[]
  ).map(({ fuel, gen }) => ({
    fuel,
    label: LABELS[fuel],
    generationGW: Math.round(gen * 10) / 10,
    installedGW: INSTALLED[fuel],
    color: COLORS[fuel],
    carbonIntensity: CARBON[fuel],
    isRenewable: RENEWABLE[fuel],
  }));

  // Weighted carbon intensity
  const totalCarbon = sources.reduce(
    (s, x) => s + x.generationGW * x.carbonIntensity, 0
  );
  const carbonIntensity = Math.round(totalCarbon / totalGenGW);

  const renewableGen = sources
    .filter(s => s.isRenewable)
    .reduce((s, x) => s + x.generationGW, 0);
  const renewablePercent = Math.round((renewableGen / totalGenGW) * 100);

  // Frequency — Indian grid targets 50 Hz ± 0.3 Hz
  const frequencyHz = +(50 + (Math.random() - 0.5) * 0.06).toFixed(3);

  // ── Regions ──────────────────────────────────────────────────────────────
  const regions: RegionData[] = [
    {
      id: 'NR', name: 'Northern Region', shortName: 'NR',
      demandGW: jitter(51, 0.03),
      generationGW: jitter(53, 0.03),
      renewablePercent: 28,
      states: ['Delhi', 'UP', 'Rajasthan', 'Punjab', 'Haryana', 'HP', 'J&K', 'Uttarakhand'],
      color: '#3b82f6',
      surplus: 0,
    },
    {
      id: 'WR', name: 'Western Region', shortName: 'WR',
      demandGW: jitter(66, 0.03),
      generationGW: jitter(68, 0.03),
      renewablePercent: 35,
      states: ['Maharashtra', 'Gujarat', 'MP', 'Chhattisgarh', 'Goa'],
      color: '#f59e0b',
      surplus: 0,
    },
    {
      id: 'SR', name: 'Southern Region', shortName: 'SR',
      demandGW: jitter(55, 0.03),
      generationGW: jitter(56, 0.03),
      renewablePercent: 45,
      states: ['Karnataka', 'Tamil Nadu', 'Andhra Pradesh', 'Telangana', 'Kerala', 'Puducherry'],
      color: '#22c55e',
      surplus: 0,
    },
    {
      id: 'ER', name: 'Eastern Region', shortName: 'ER',
      demandGW: jitter(30, 0.03),
      generationGW: jitter(34, 0.03),
      renewablePercent: 12,
      states: ['West Bengal', 'Bihar', 'Jharkhand', 'Odisha', 'Sikkim'],
      color: '#f97316',
      surplus: 0,
    },
    {
      id: 'NER', name: 'North-Eastern Region', shortName: 'NER',
      demandGW: jitter(4.2, 0.04),
      generationGW: jitter(3.8, 0.04),
      renewablePercent: 55,
      states: ['Assam', 'Meghalaya', 'Manipur', 'Mizoram', 'Nagaland', 'Tripura', 'Arunachal'],
      color: '#8b5cf6',
      surplus: 0,
    },
  ].map(r => ({ ...r, surplus: +(r.generationGW - r.demandGW).toFixed(2), isSimulated: true }));

  // ── 24-hour history (past 24 h in 30-min slots) ───────────────────────────
  const history24h: ForecastPoint[] = [];
  for (let i = 47; i >= 0; i--) {
    const ts = new Date(now.getTime() - i * 30 * 60 * 1000);
    const th = ts.getHours();
    const tm = ts.getMinutes();
    history24h.push({
      time: `${String(th).padStart(2, '0')}:${String(tm).padStart(2, '0')}`,
      timestamp: ts.getTime(),
      solarGW: +jitter(solarForHour(th, tm), 0.08).toFixed(1),
      windGW:  +jitter(windForHour(th, tm), 0.1).toFixed(1),
      demandGW: +jitter(demandForHour(th, tm), 0.02).toFixed(1),
    });
  }

  // ── 24-hour forecast (next 24 h in 30-min slots) ──────────────────────────
  const forecast24h: ForecastPoint[] = [];
  for (let i = 0; i <= 48; i++) {
    const ts = new Date(now.getTime() + i * 30 * 60 * 1000);
    const th = ts.getHours();
    const tm = ts.getMinutes();
    forecast24h.push({
      time: `${String(th).padStart(2, '0')}:${String(tm).padStart(2, '0')}`,
      timestamp: ts.getTime(),
      solarGW: +jitter(solarForHour(th, tm), 0.06).toFixed(1),
      windGW:  +jitter(windForHour(th, tm), 0.09).toFixed(1),
      demandGW: +jitter(demandForHour(th, tm), 0.02).toFixed(1),
    });
  }

  return {
    timestamp: now,
    frequencyHz,
    totalDemandGW: +demandGW.toFixed(1),
    totalGenerationGW: +totalGenGW.toFixed(1),
    surplusGW: +surplusGW.toFixed(2),
    carbonIntensity,
    renewablePercent,
    sources,
    regions,
    forecast24h,
    history24h,
  };
}
