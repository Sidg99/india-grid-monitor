# India Grid Monitor

A real-time electricity grid dashboard for India, inspired by [kilowatts.io](https://www.kilowatts.io/).

Built with React + TypeScript + Vite. Data from [Electricity Maps](https://electricitymaps.com) and [Open-Meteo](https://open-meteo.com).

---

## What it shows

| Panel | Data | Source |
|---|---|---|
| Total demand & generation | Live GW | Electricity Maps (`IN` zone) |
| Solar & wind output | Live GW | Electricity Maps |
| Carbon intensity | Live gCO₂/kWh | Electricity Maps |
| Renewable % | Live | Electricity Maps |
| Regional breakdown | Live GW per zone | Electricity Maps (IN-NO / IN-WE / IN-SO / IN-EA / IN-NE) |
| Solar & wind forecast | Real weather → estimated GW | Open-Meteo (free, no key) |
| Wholesale market prices | **Modelled** — not live | Based on IEX / CERC FY 2024-25 averages |

> **Sandbox vs production key:** Electricity Maps sandbox keys return intentionally inaccurate numbers for integration testing. All panels that say **LIVE** will show real data only with a production key. See [Data Sources](#data-sources) below.

---

## Getting started

### 1. Clone and install

```bash
git clone https://github.com/Sidg99/india-grid-monitor.git
cd india-grid-monitor
npm install
```

### 2. Add your Electricity Maps key

```bash
cp .env.example .env
# Edit .env and replace your_key_here with your key
```

Get a free sandbox key (for testing) or a production key at [api.electricitymaps.com](https://api.electricitymaps.com).

### 3. Run

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Data sources

### Electricity Maps (generation mix, carbon, regional)

- API docs: [docs.electricitymaps.com](https://docs.electricitymaps.com)
- Zones used: `IN` (national), `IN-NO`, `IN-WE`, `IN-SO`, `IN-EA`, `IN-NE`
- Set via `ELECTRICITY_MAPS_TOKEN` in `.env` (dev proxy) and Vercel project env vars (prod proxy)
- **Sandbox key** → data is intentionally wrong (their disclaimer: *"SANDBOX MODE: intentionally inaccurate data for integration testing"*)
- **Production key** → real-time generation mix, carbon intensity, and per-zone breakdowns

### Open-Meteo (solar & wind forecast)

- Free, no API key required
- Fetches `shortwave_radiation` and `wind_speed_100m` at 22.5°N, 82.5°E (central India)
- Converts weather readings to estimated GW using India's installed capacity (CEA 2024-25):
  - Solar: 100 GW installed · peak factor 0.65
  - Wind: 47 GW installed · simplified power curve (cut-in 3 m/s, rated 12 m/s)
- Single-point approximation — India spans ~21° of latitude so regional accuracy varies

### Wholesale market (DAM / RTM / TAM)

**No free real-time API exists for Indian power exchange prices.** This panel is modelled.

- Price levels based on IEX FY 2024-25 averages from [CERC Market Monitoring Report](http://www.cercind.gov.in)
- Hourly shape based on typical merit-order dispatch (cheap overnight, peak evening)
- IEX provides data via a paid membership API — [iexindia.com](https://www.iexindia.com)
- Vidyut Pravah (govt portal) shows prices in its UI but has no public API
- See [CONTRIBUTING.md](CONTRIBUTING.md#the-iex-data-gap) for full detail on this known gap

### Simulation fallback

If the Electricity Maps API is unavailable or returns zeros, the app falls back to `buildSnapshot()` in `src/data/gridSimulator.ts` — a realistic model based on CEA installed capacities and POSOCO demand patterns. All simulated panels are labelled.

---

## Tech stack

| | |
|---|---|
| Framework | React 18 + TypeScript |
| Build | Vite |
| Charts | Recharts |
| Styling | Tailwind CSS (dark theme) |
| Icons | lucide-react |
| Date handling | date-fns |

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for a full guide including data source details, known gaps, and ideas for future improvements.

---

## License

MIT © 2025 [Sidg99](https://github.com/Sidg99)
