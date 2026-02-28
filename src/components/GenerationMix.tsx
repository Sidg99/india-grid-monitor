import { ReactNode } from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { GenerationSource } from '../types';

interface GenerationMixProps {
  sources: GenerationSource[];
  totalGW: number;
  provenance?: ReactNode;
}

function CustomTooltip({ active, payload }: any) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload as GenerationSource & { _total: number };
  const pct = ((d.generationGW / d._total) * 100).toFixed(1);
  return (
    <div className="rounded-lg border border-slate-600 bg-slate-800 px-3 py-2 text-xs shadow-xl">
      <p className="mb-1 font-semibold text-white">{d.label}</p>
      <p className="text-slate-300">
        {d.generationGW} GW <span className="text-slate-500">({pct}%)</span>
      </p>
    </div>
  );
}

export function GenerationMix({ sources, totalGW, provenance }: GenerationMixProps) {
  const data = sources
    .filter(s => s.generationGW > 0)
    .sort((a, b) => b.generationGW - a.generationGW)
    .map(s => ({ ...s, _total: totalGW }));

  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-800/60 p-4">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">Generation Mix</h2>
        {provenance}
      </div>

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

      <div className="mt-3 space-y-1.5">
        {data.map((s) => {
          const pct = (s.generationGW / totalGW) * 100;
          return (
            <div key={s.fuel} className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ backgroundColor: s.color }} />
              <span className="w-20 shrink-0 text-xs text-slate-300">{s.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-700">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: s.color }} />
              </div>
              <span className="w-14 shrink-0 text-right font-mono text-xs text-slate-400">{s.generationGW} GW</span>
            </div>
          );
        })}
      </div>

      <p className="mt-3 text-right text-xs text-slate-600">
        Total: <span className="font-mono text-slate-400">{totalGW.toFixed(1)} GW</span>
      </p>
    </div>
  );
}
