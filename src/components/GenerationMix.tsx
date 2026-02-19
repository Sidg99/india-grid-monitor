import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { GenerationSource } from '../types';

interface GenerationMixProps {
  sources: GenerationSource[];
  totalGW: number;
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as GenerationSource;
  const pct = ((d.generationGW / payload[0].payload._total) * 100).toFixed(1);
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg px-3 py-2 text-xs shadow-xl">
      <p className="font-semibold text-white mb-1">{d.label}</p>
      <p className="text-slate-300">{d.generationGW} GW <span className="text-slate-500">({pct}%)</span></p>
      <p className="text-slate-400">Installed: {d.installedGW} GW</p>
      <p className="text-slate-400">Carbon: {d.carbonIntensity} gCO₂/kWh</p>
    </div>
  );
}

export function GenerationMix({ sources, totalGW }: GenerationMixProps) {
  const data = sources
    .filter(s => s.generationGW > 0)
    .sort((a, b) => b.generationGW - a.generationGW)
    .map(s => ({ ...s, _total: totalGW }));

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-4">
      <h2 className="text-slate-300 text-sm font-semibold uppercase tracking-wider mb-4">
        Generation Mix
      </h2>

      {/* Donut chart */}
      <div className="h-52">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius="55%"
              outerRadius="80%"
              dataKey="generationGW"
              strokeWidth={2}
              stroke="#1e293b"
            >
              {data.map((entry) => (
                <Cell key={entry.fuel} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip content={<CustomTooltip />} />
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Legend rows with capacity bars */}
      <div className="mt-3 space-y-1.5">
        {data.map((s) => {
          const pct = (s.generationGW / totalGW) * 100;
          const utilisation = (s.generationGW / s.installedGW) * 100;
          return (
            <div key={s.fuel} className="flex items-center gap-2 group">
              <span
                className="w-2.5 h-2.5 rounded-sm shrink-0"
                style={{ backgroundColor: s.color }}
              />
              <span className="text-slate-300 text-xs w-20 shrink-0">{s.label}</span>
              {/* Generation bar */}
              <div className="flex-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${pct}%`, backgroundColor: s.color }}
                />
              </div>
              <span className="text-slate-400 text-xs font-mono w-14 text-right shrink-0">
                {s.generationGW} GW
              </span>
              <span className="text-slate-600 text-xs font-mono w-10 text-right shrink-0 hidden sm:block">
                {utilisation.toFixed(0)}%
              </span>
            </div>
          );
        })}
      </div>

      <p className="text-slate-600 text-xs mt-3 text-right">
        Total: <span className="text-slate-400 font-mono">{totalGW.toFixed(1)} GW</span>
        <span className="ml-2">· % = utilisation of installed capacity</span>
      </p>
    </div>
  );
}
