import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import { ForecastPoint } from '../types';

interface DemandSupplyChartProps {
  history: ForecastPoint[];
  forecast: ForecastPoint[];
  nowTimestamp: number;
}

function CustomTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="text-slate-400 font-mono mb-1">{label}</p>
      {payload.map((p: any) => (
        <p key={p.name} style={{ color: p.color }} className="font-mono">
          {p.name}: {p.value} GW
        </p>
      ))}
    </div>
  );
}

export function DemandSupplyChart({ history, forecast, nowTimestamp: _nowTimestamp }: DemandSupplyChartProps) {
  const thinned = [...history, ...forecast].filter((_, i) => i % 2 === 0);

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-4">
      <h2 className="text-slate-300 text-sm font-semibold uppercase tracking-wider mb-4">
        Demand Forecast — 48 h
      </h2>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={thinned} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id="gDemand" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor="#3b82f6" stopOpacity={0.4} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="#334155" strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="time"
              tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'monospace' }}
              tickLine={false}
              axisLine={false}
              interval={5}
            />
            <YAxis
              tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'monospace' }}
              tickLine={false}
              axisLine={false}
              unit=" GW"
              domain={['auto', 'auto']}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine y={220} stroke="#ef4444" strokeDasharray="3 3"
              label={{ value: 'Peak', fill: '#ef4444', fontSize: 9, position: 'right' }} />
            <Area
              type="monotone"
              dataKey="demandGW"
              name="Demand"
              stroke="#3b82f6"
              strokeWidth={2}
              fill="url(#gDemand)"
              dot={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
