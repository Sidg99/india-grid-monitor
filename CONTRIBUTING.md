# Contributing to India Grid Monitor

Thanks for contributing.

## Current data policy

This project is currently in **real-data mode only**.

- Primary source: NPP MERIT endpoints
- No simulated fallback in UI
- No modelled market/forecast/carbon/regional panels

If a metric does not have a reliable free real-time source, we hide it.

## Development setup

```bash
git clone https://github.com/Sidg99/india-grid-monitor.git
cd india-grid-monitor
npm install
npm run dev
```

## Architecture

Main runtime flow:

- `src/api/npp.ts` fetches and maps NPP data
- `src/hooks/useGridData.ts` polls and manages live/error state
- `src/App.tsx` renders only real-data panels

## Testing

```bash
npm run test
npm run build
```

Please run both before opening a change.

## Guidelines

- Do not add simulated or modelled values to visible panels.
- If a value is derived, document exactly how in code comments and README.
- Prefer explicit "not available" over silent fallback.

## Roadmap contributions welcome

- Regional/state-level live APIs
- Live carbon-intensity source for India
- Real exchange APIs if/when available
- Data freshness and anomaly monitoring

## License

By contributing, you agree that your contributions are licensed under the MIT license.
