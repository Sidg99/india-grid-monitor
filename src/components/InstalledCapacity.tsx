import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import { GenerationSource } from '../types';

interface InstalledCapacityProps {
  sources: GenerationSource[];
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as GenerationSource;
  const util = ((d.generationGW / d.installedGW) * 100).toFixed(0);
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-white mb-1">{d.label}</p>
      <p className="text-slate-300">Installed: <span className="font-mono">{d.installedGW} GW</span></p>
      <p className="text-slate-300">Generating: <span className="font-mono">{d.generationGW} GW</span></p>
      <p className="text-slate-400">Utilisation: <span className="font-mono">{util}%</span></p>
    </div>
  );
}

export function InstalledCapacity({ sources }: InstalledCapacityProps) {
  const data = [...sources].sort((a, b) => b.installedGW - a.installedGW);

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-4">
      <h2 className="text-slate-300 text-sm font-semibold uppercase tracking-wider mb-1">
        Installed Capacity vs Current Generation
      </h2>
      <p className="text-slate-500 text-xs mb-4">
        Light bar = installed capacity &nbsp;|&nbsp; Dark bar = current generation
      </p>

      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }} barGap={2}>
            <XAxis
              dataKey="label"
              tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'monospace' }}
              tickLine={false}
              axisLine={false}
            />
            <YAxis
              tick={{ fill: '#64748b', fontSize: 10, fontFamily: 'monospace' }}
              tickLine={false}
              axisLine={false}
              unit=" GW"
            />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.04)' }} />

            {/* Installed capacity (background bar) */}
            <Bar dataKey="installedGW" name="Installed" radius={[3, 3, 0, 0]} opacity={0.25}>
              {data.map((d) => <Cell key={d.fuel} fill={d.color} />)}
            </Bar>

            {/* Current generation (foreground bar) */}
            <Bar dataKey="generationGW" name="Generating" radius={[3, 3, 0, 0]}>
              {data.map((d) => <Cell key={d.fuel} fill={d.color} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
