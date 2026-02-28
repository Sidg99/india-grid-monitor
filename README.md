# India Grid Monitor

Real-time electricity dashboard for India, inspired by [kilowatts.io](https://www.kilowatts.io/).

This project now runs in **real-data mode only**:
- Primary source: National Power Portal (NPP / MERIT feed)
- No simulated fallback
- No modelled market or forecast panels

## Live panels currently shown

| Panel | Data | Source |
|---|---|---|
| Total demand | GW | NPP demand met |
| Total generation | GW | NPP fuel-wise generation |
| Fuel mix (thermal/gas/nuclear/hydro/solar/wind) | GW + share | NPP |
| Surplus / deficit | generation - demand | NPP-derived |
| Last 24h trend (demand, solar, wind) | time series | NPP |

## Intentionally hidden (until reliable live APIs exist)

- Carbon intensity
- Regional breakdown (NR/WR/SR/ER/NER)
- Exchange market prices (DAM/RTM/TAM)
- Weather-based generation forecast

These are hidden because we currently do not have reliable free real-time APIs for them.

## Data source details

NPP dashboard:
- https://npp.gov.in/dashBoard/gc-map-dashboard-meritchart

Endpoints used:
- `/dashBoard/demandmet1chartdata?date=YYYY-MM-DD` (demand met)
- `/dashBoard/demandmet2chartdata?date=YYYY-MM-DD` (fuel-wise generation)

No API key is required.

## Getting started

```bash
git clone https://github.com/Sidg99/india-grid-monitor.git
cd india-grid-monitor
npm install
npm run dev
```

Open `http://localhost:3000`.

## Scripts

- `npm run dev` - local dev server
- `npm run build` - production build
- `npm run test` - unit tests (Vitest)

## Tech stack

- React 18 + TypeScript
- Vite
- Recharts
- Tailwind CSS

## License

MIT
