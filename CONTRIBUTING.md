# Contributing to India Grid Monitor

Thank you for your interest. This document covers the architecture, known data gaps, and ideas for future work.

---

## Development setup

```bash
git clone https://github.com/Sidg99/india-grid-monitor.git
cd india-grid-monitor
npm install
cp .env.example .env   # add your Electricity Maps key
npm run dev            # http://localhost:3000
```

---

## Architecture

```
src/
  api/
    electricityMaps.ts   # Electricity Maps API client + types
    mapToSnapshot.ts     # Maps EM responses → GridSnapshot
    indiaMarkets.ts      # Wholesale market simulation (IEX/CERC averages)
    openMeteo.ts         # Open-Meteo weather → solar/wind GW estimates
  components/            # React UI components (one file per panel)
  data/
    gridSimulator.ts     # Full simulation fallback (CEA capacity figures)
  hooks/
    useGridData.ts       # Main data hook (EM + Open-Meteo, 5-min refresh)
    useMarketData.ts     # Market data hook (15-min refresh)
  types/
    index.ts             # All shared TypeScript types
```

### Data flow

```
Electricity Maps API ──► mapToSnapshot.ts ──► useGridData ──► App
Open-Meteo API       ──► openMeteo.ts     ──┘
gridSimulator.ts     ──► fallback if API fails or returns zeros
indiaMarkets.ts      ──► useMarketData ──► MarketOverview
```

---

## Electricity Maps API quirk — national vs regional zones

This is the most important gotcha in the codebase.

**National zone (`IN`)** returns a flat object:
```json
{
  "powerProductionBreakdown": { "coal": 120000, "solar": 45000, ... },
  "powerConsumptionTotal": 185000,
  "renewablePercentage": 28
}
```

**Regional zones (`IN-NO`, `IN-WE`, `IN-SO`, `IN-EA`, `IN-NE`)** return a completely different shape:
```json
{
  "zone": "IN-NO",
  "data": [{
    "datetime": "2026-02-18T23:00:00.000Z",
    "isEstimated": true,
    "estimationMethod": "SANDBOX_MODE_DATA",
    "mix": { "coal": 38440, "wind": 647, "solar": 0, "hydro": 3497, ... }
  }]
}
```

This difference is handled in `mapToSnapshot.ts` — `buildRegions()` reads `data[0].mix`, sums all fuel values for total generation GW, and computes renewable % from the renewable fuel subset.

---

## What is real vs modelled

| Panel | Reality |
|---|---|
| Generation mix | Real (Electricity Maps `IN` zone) |
| Carbon intensity | Real (Electricity Maps) |
| Renewable % | Real (Electricity Maps) |
| Regional GW (NR/WR/SR/ER/NER) | Real (Electricity Maps per zone) |
| Solar & wind forecast | Real weather → estimated GW (Open-Meteo) |
| DAM / RTM / TAM prices | **Modelled** — no free API exists |
| Exchange volume (MU) | **Modelled** |

All modelled panels show an amber "Modelled · not live data" badge.

---

## The IEX data gap

India's power exchange data is a well-known open data problem.

**What exists:**
- [IEX (Indian Energy Exchange)](https://www.iexindia.com) operates DAM, RTM, and TAM markets
- [PXIL](https://powerexindia.in) and [HPX](https://hpx.in) are the other exchanges
- CERC publishes annual [Market Monitoring Reports](http://www.cercind.gov.in) with historical averages
- [Vidyut Pravah](https://vidyutpravah.in) (Ministry of Power) shows market prices in its mobile/web UI

**What doesn't exist:**
- No free real-time API for DAM/RTM clearing prices
- IEX's website is a Next.js app — data loads client-side, no accessible JSON endpoints
- Vidyut Pravah has no public API (connection is blocked for automated requests)
- IEX CSV exports exist but require manual download through their web portal

**IEX API** is available to registered members (institutional access, paid). Contact [contact@iexindia.com](mailto:contact@iexindia.com) for pricing.

**How the simulation works:**
`src/api/indiaMarkets.ts` models prices using:
- An hourly base price curve from CERC FY 2024-25 annual averages
- Seasonal multipliers (demand peaks May-June, troughs February-March)
- RTM premium of ~22% over DAM (typical IEX pattern)
- Volume estimates: DAM ~145 MU/day, RTM ~38 MU/day, TAM ~14 MU/day

**Context:** ~95% of India's electricity moves through long-term PPAs between generators and state utilities — the power exchange handles only the short-term balancing volume (~4-5% of demand). This is structurally very different from European markets (ENTSO-E) where exchange volumes are much higher and data is freely available.

---

## Sandbox key vs production key

Electricity Maps issues two key types:

| | Sandbox | Production |
|---|---|---|
| Cost | Free | Paid (contact EM for pricing) |
| Data | Intentionally wrong (`"SANDBOX_MODE_DATA"`) | Real-time |
| Good for | Testing the data pipeline | Actual deployment |

The API response includes `"estimationMethod": "SANDBOX_MODE_DATA"` and a `_disclaimer` field when using a sandbox key. The app currently does not surface this warning in the UI — a future improvement would be to detect this and show a banner.

---

## Ideas for future improvements

### Data
- [ ] Detect `estimationMethod: SANDBOX_MODE_DATA` in API responses and show a prominent warning banner
- [ ] Add IEX CSV import — allow users to manually upload a downloaded IEX CSV to show real (if lagged) market prices
- [ ] Use multiple Open-Meteo coordinate points (e.g. one per region) for more accurate regional solar/wind estimates
- [ ] Integrate CEA's free API for installed capacity data (keeps the capacity figures current automatically)
- [ ] Add POSOCO real-time frequency data if it becomes available via API

### UI
- [ ] Dark/light mode toggle
- [ ] Mobile-optimised layout (currently designed for desktop/wide screens)
- [ ] Add a "data freshness" indicator showing the actual timestamp of the last EM data point
- [ ] State-level breakdown (currently only 5 regional zones from EM)
- [ ] Interconnector flow diagram between regions

### Infrastructure
- [ ] Add a simple backend proxy (Node/Cloudflare Worker) so the Electricity Maps key is not exposed in the client bundle
- [ ] Automated tests for the data mapping layer (especially the national vs regional zone quirk)

---

## Licence

MIT © 2025 [Sidg99](https://github.com/Sidg99). Contributions welcome via pull request.
