import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine,
} from 'recharts';
import { ForecastPoint } from '../types';
import { utcToISTHHMM } from '../utils/time';

interface ForecastChartProps {
  history: ForecastPoint[];
  forecast: ForecastPoint[];
  nowTimestamp: number;
}

function AxisTick({ x, y, payload }: any) {
  return (
    <text x={x} y={y + 12} fill="#64748b" fontSize={10} textAnchor="middle" fontFamily="monospace">
      {payload.value}
    </text>
  );
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="text-slate-400 mb-1 font-mono">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="font-mono">
          {p.name}: {p.value} GW
        </p>
      ))}
    </div>
  );
}

export function ForecastChart({ history, forecast, nowTimestamp }: ForecastChartProps) {
  // Combine history + forecast; mark the "now" boundary
  const combined = [
    ...history.map(p => ({ ...p, isForecast: false })),
    ...forecast.map(p => ({ ...p, isForecast: true  })),
  ];

  // Thin out to every 2nd point to reduce clutter
  const thinned = combined
    .filter((_, i) => i % 2 === 0)
    .map(p => ({
      ...p,
      solarActual: p.isForecast ? null : p.solarGW,
      solarForecast: p.isForecast ? p.solarGW : null,
      windActual: p.isForecast ? null : p.windGW,
      windForecast: p.isForecast ? p.windGW : null,
    }));

  const nowLabel = utcToISTHHMM(nowTimestamp);

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-4">
      <div className="flex items-center justify-between mb-1">
        <h2 className="text-slate-300 text-sm font-semibold uppercase tracking-wider">
          Solar &amp; Wind — 24 h History + 24 h Forecast
        </h2>
        <span className="text-xs text-slate-500">
          Forecast via{' '}
          <a
            href="https://open-meteo.com"
            target="_blank"
            rel="noopener noreferrer"
            className="text-blue-400 hover:text-blue-300 underline underline-offset-2"
          >
            Open-Meteo
          </a>
        </span>
      </div>
      <p className="text-slate-500 text-xs mb-4">
        Dashed = forecast &nbsp;|&nbsp; Solid = actual &nbsp;|&nbsp;
        <span className="text-orange-400">■</span> Solar &nbsp;
        <span className="text-green-400">■</span> Wind
      </p>

      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={thinned} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="gSolar" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#f97316" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="gWind" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#22c55e" stopOpacity={0.35} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#334155" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="time"
              tick={<AxisTick />}
              tickLine={false}
              axisLine={false}
              interval={5}
            />
            <YAxis
              tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'monospace' }}
              tickLine={false}
              axisLine={false}
              unit=" GW"
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              x={nowLabel}
              stroke="#94a3b8"
              strokeDasharray="4 4"
              label={{ value: 'NOW', fill: '#94a3b8', fontSize: 10, position: 'insideTopRight' }}
            />
            <Area
              type="monotone"
              dataKey="solarActual"
              name="Solar (actual)"
              stroke="#f97316"
              strokeWidth={1.5}
              fill="url(#gSolar)"
              dot={false}
            />
            <Area
              type="monotone"
              dataKey="solarForecast"
              name="Solar (forecast)"
              stroke="#f97316"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              fill="url(#gSolar)"
              dot={false}
            />
            <Area
              type="monotone"
              dataKey="windActual"
              name="Wind (actual)"
              stroke="#22c55e"
              strokeWidth={1.5}
              fill="url(#gWind)"
              dot={false}
            />
            <Area
              type="monotone"
              dataKey="windForecast"
              name="Wind (forecast)"
              stroke="#22c55e"
              strokeWidth={1.5}
              strokeDasharray="4 3"
              fill="url(#gWind)"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
