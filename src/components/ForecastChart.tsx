import { ReactNode } from 'react';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { ForecastPoint } from '../types';

interface ForecastChartProps {
  points: ForecastPoint[];
  provenance?: ReactNode;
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
    <div className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-xs shadow-xl">
      <p className="mb-1 font-mono text-slate-400">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="font-mono">
          {p.name}: {p.value} GW
        </p>
      ))}
    </div>
  );
}

export function ForecastChart({ points, provenance }: ForecastChartProps) {
  const thinned = points.filter((_, i) => i % 2 === 0);

  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-800/60 p-4">
      <div className="mb-1 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
            Last 24h Trend: Demand, Solar, Wind
          </h2>
          {provenance}
        </div>
        <span className="text-xs text-slate-500">NPP measured values</span>
      </div>

      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={thinned} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid stroke="#334155" strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="time" tick={<AxisTick />} tickLine={false} axisLine={false} interval={5} />
            <YAxis
              tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'monospace' }}
              tickLine={false}
              axisLine={false}
              unit=" GW"
            />
            <Tooltip content={<CustomTooltip />} />
            <Line type="monotone" dataKey="demandGW" name="Demand" stroke="#60a5fa" strokeWidth={2} dot={false} />
            <Line type="monotone" dataKey="solarGW" name="Solar" stroke="#f97316" strokeWidth={1.8} dot={false} />
            <Line type="monotone" dataKey="windGW" name="Wind" stroke="#22c55e" strokeWidth={1.8} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
