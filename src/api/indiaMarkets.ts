/**
 * India Wholesale Electricity Market data
 *
 * Markets operated by IEX (Indian Energy Exchange) and PXIL:
 *  - DAM  : Day-Ahead Market       — closed double-sided auction, next-day 15-min blocks
 *  - RTM  : Real-Time Market       — gate closure 1 h before delivery, 15-min blocks
 *  - TAM  : Term-Ahead Market      — intra-day to 11-day-ahead bilateral contracts
 *
 * Real API: IEX offers a paid data subscription at https://www.iexindia.com/
 * CERC also publishes daily market-monitoring reports (PDF).
 *
 * This module provides a realistic simulation of IEX market prices and volumes
 * based on publicly reported annual averages and seasonal patterns (FY 2024-25).
 * Replace buildMarketSnapshot() with a real IEX API call when you have a key.
 *
 * Key reference values (IEX annual report / CERC market monitoring):
 *  - DAM avg price FY24-25  : ₹4,300–4,800/MWh
 *  - RTM avg price FY24-25  : ₹4,800–5,500/MWh
 *  - DAM volume             : ~130–160 MU/day
 *  - RTM volume             : ~30–50 MU/day (growing rapidly since 2020 launch)
 *  - TAM volume             : ~10–20 MU/day
 *  - India total demand     : ~4,400–5,000 MU/day
 *  - Exchange as % of demand: ~3.5–5%
 */

import { MarketData, MarketSegment, HourlyPrice } from '../types';

// ── Typical hourly DAM base price pattern (₹/MWh, FY24-25 averages) ─────────
// Reflects merit-order dispatch: cheap overnight → morning ramp → solar trough
// midday → steep evening peak when solar disappears and demand spikes.
const DAM_HOUR_BASE: number[] = [
  3100, 2900, 2700, 2600, 2700, 3200,  // 00–05  off-peak
  4800, 6200, 6400, 5200, 4400, 3800,  // 06–11  morning ramp
  3500, 3300, 3400, 3700, 4100, 5200,  // 12–17  solar trough → dusk
  7200, 8100, 7600, 6300, 4800, 3600,  // 18–23  evening peak
];

// RTM typically clears 15–30% above DAM due to balancing urgency
const RTM_PREMIUM = 0.22;

// Seasonal multiplier (India demand peaks May–Jun, troughs Feb–Mar)
function seasonalFactor(month: number): number {
  const factors = [0.95, 0.90, 0.92, 0.98, 1.08, 1.12, 1.10, 1.05, 1.00, 0.97, 0.95, 0.94];
  return factors[month];
}

// Add ±noise% random variation so the chart doesn't look perfectly flat
function jitter(value: number, pct = 0.08): number {
  return value * (1 + (Math.random() - 0.5) * 2 * pct);
}

/**
 * Build a realistic MarketData snapshot for "right now".
 * All values are simulated — replace with IEX API data when available.
 */
export function buildMarketSnapshot(now = new Date()): MarketData {
  const istHour  = now.getUTCHours() + 5 + Math.floor((now.getUTCMinutes() + 30) / 60);
  const hour     = istHour % 24;
  const sf       = seasonalFactor(now.getUTCMonth());

  // ── Current (most recent block) prices ──────────────────────────────────
  const damNow = jitter(DAM_HOUR_BASE[hour] * sf);
  const rtmNow = jitter(damNow * (1 + RTM_PREMIUM));
  const tamNow = jitter(damNow * 1.06);   // TAM forward premium

  // ── Day-average prices (average over hours 0..hour) ─────────────────────
  const hoursElapsed = hour + 1;
  const damDayAvg = (
    DAM_HOUR_BASE.slice(0, hoursElapsed).reduce((s, v) => s + v, 0) / hoursElapsed
  ) * sf;
  const rtmDayAvg = damDayAvg * (1 + RTM_PREMIUM);
  const tamDayAvg = damDayAvg * 1.05;

  // ── Volumes today (scale by hours elapsed out of 24) ────────────────────
  // DAM volumes are front-loaded (cleared for full day by 10 AM)
  const dayFraction      = Math.min(hoursElapsed / 24, 1);
  const damVolumeMU      = jitter(145 * dayFraction, 0.06);   // ~145 MU/day total
  const rtmVolumeMU      = jitter(38  * dayFraction, 0.08);   // ~38  MU/day total
  const tamVolumeMU      = jitter(14  * dayFraction, 0.07);   // ~14  MU/day total

  // ── India demand estimate for the day so far (MU) ───────────────────────
  // Average demand ~4,600 MU/day; scale by fraction + seasonal factor
  const demandTodayMU = 4600 * sf * dayFraction;

  function pct(vol: number) {
    return Math.round((vol / demandTodayMU) * 1000) / 10;
  }

  const dam: MarketSegment = {
    currentPriceMWh:  Math.round(damNow),
    avgPriceMWh:      Math.round(damDayAvg),
    volumeTodayMU:    Math.round(damVolumeMU * 10) / 10,
    percentOfDemand:  pct(damVolumeMU),
  };
  const rtm: MarketSegment = {
    currentPriceMWh:  Math.round(rtmNow),
    avgPriceMWh:      Math.round(rtmDayAvg),
    volumeTodayMU:    Math.round(rtmVolumeMU * 10) / 10,
    percentOfDemand:  pct(rtmVolumeMU),
  };
  const tam: MarketSegment = {
    currentPriceMWh:  Math.round(tamNow),
    avgPriceMWh:      Math.round(tamDayAvg),
    volumeTodayMU:    Math.round(tamVolumeMU * 10) / 10,
    percentOfDemand:  pct(tamVolumeMU),
  };

  const totalVolumeMU       = dam.volumeTodayMU + rtm.volumeTodayMU + tam.volumeTodayMU;
  const totalPercentOfDemand = pct(totalVolumeMU);

  // ── 24-hour price curve for today ───────────────────────────────────────
  const hourlyPrices: HourlyPrice[] = DAM_HOUR_BASE.map((base, h) => {
    const dam24 = Math.round(jitter(base * sf));
    const isPast = h <= hour;
    return {
      time: `${String(h).padStart(2, '0')}:00`,
      dam:  dam24,
      rtm:  isPast ? Math.round(dam24 * (1 + RTM_PREMIUM)) : null,
    };
  });

  return { dam, rtm, tam, totalVolumeMU, totalPercentOfDemand, hourlyPrices, isSimulated: true };
}
