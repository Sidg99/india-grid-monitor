import clsx from 'clsx';
import { TrendingUp, TrendingDown, Minus, Wifi, WifiOff } from 'lucide-react';
import { RegionData } from '../types';
import { ReactNode } from 'react';

interface RegionalBreakdownProps {
  regions: RegionData[];
  provenance?: ReactNode;
}

export function RegionalBreakdown({ regions, provenance }: RegionalBreakdownProps) {
  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <h2 className="text-slate-300 text-sm font-semibold uppercase tracking-wider">
            Regional Grid Overview
          </h2>
          {provenance}
        </div>
        <div className="flex items-center gap-3 text-[10px] text-slate-500">
          <span className="flex items-center gap-1"><Wifi className="w-3 h-3 text-green-400" /> Live</span>
          <span className="flex items-center gap-1"><WifiOff className="w-3 h-3 text-amber-400" /> Simulated</span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-slate-500 border-b border-slate-700">
              <th className="text-left pb-2 pr-3 font-medium">Region</th>
              <th className="text-right pb-2 px-3 font-medium">Demand</th>
              <th className="text-right pb-2 px-3 font-medium">Generation</th>
              <th className="text-right pb-2 px-3 font-medium">Surplus</th>
              <th className="text-right pb-2 px-3 font-medium">Renewable</th>
              <th className="text-left pb-2 pl-3 font-medium hidden md:table-cell">States</th>
            </tr>
          </thead>
          <tbody>
            {regions.map((r) => (
              <tr
                key={r.id}
                className="border-b border-slate-700/40 hover:bg-slate-700/20 transition-colors"
              >
                {/* Region name */}
                <td className="py-2.5 pr-3">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: r.color }}
                    />
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="font-semibold text-slate-200">{r.shortName}</p>
                        {r.isSimulated
                          ? <WifiOff className="w-3 h-3 text-amber-500" aria-label="Simulated data" />
                          : <Wifi    className="w-3 h-3 text-green-500" aria-label="Live data" />
                        }
                      </div>
                      <p className="text-slate-500 text-[10px]">{r.name}</p>
                    </div>
                  </div>
                </td>

                {/* Demand */}
                <td className="py-2.5 px-3 text-right font-mono text-slate-300">
                  {r.demandGW.toFixed(1)} GW
                </td>

                {/* Generation */}
                <td className="py-2.5 px-3 text-right font-mono text-slate-300">
                  {r.generationGW.toFixed(1)} GW
                </td>

                {/* Surplus/Deficit */}
                <td className="py-2.5 px-3 text-right font-mono">
                  <span
                    className={clsx('flex items-center justify-end gap-1', {
                      'text-green-400': r.surplus > 0.5,
                      'text-red-400':   r.surplus < -0.5,
                      'text-slate-400': Math.abs(r.surplus) <= 0.5,
                    })}
                  >
                    {r.surplus > 0.5 ? (
                      <TrendingUp className="w-3 h-3" />
                    ) : r.surplus < -0.5 ? (
                      <TrendingDown className="w-3 h-3" />
                    ) : (
                      <Minus className="w-3 h-3" />
                    )}
                    {r.surplus > 0 ? '+' : ''}{r.surplus.toFixed(1)} GW
                  </span>
                </td>

                {/* Renewable % */}
                <td className="py-2.5 px-3 text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <div className="w-12 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-green-500 rounded-full"
                        style={{ width: `${r.renewablePercent}%` }}
                      />
                    </div>
                    <span className="text-green-400 font-mono">{r.renewablePercent}%</span>
                  </div>
                </td>

                {/* States */}
                <td className="py-2.5 pl-3 text-slate-500 hidden md:table-cell">
                  {r.states.slice(0, 3).join(', ')}
                  {r.states.length > 3 && ` +${r.states.length - 3}`}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Summary bar */}
      <div className="mt-4 h-3 flex rounded-full overflow-hidden gap-px">
        {regions.map((r) => {
          const total = regions.reduce((s, x) => s + x.demandGW, 0);
          const pct = (r.demandGW / total) * 100;
          return (
            <div
              key={r.id}
              title={`${r.shortName}: ${r.demandGW.toFixed(1)} GW (${pct.toFixed(0)}%)`}
              className="transition-all duration-700"
              style={{ width: `${pct}%`, backgroundColor: r.color }}
            />
          );
        })}
      </div>
      <div className="flex justify-between mt-1">
        {regions.map((r) => (
          <span key={r.id} className="text-slate-500 text-[10px] font-mono" style={{ color: r.color }}>
            {r.shortName}
          </span>
        ))}
      </div>
    </div>
  );
}
