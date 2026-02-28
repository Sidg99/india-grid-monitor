import clsx from 'clsx';
import { Zap, TrendingUp, TrendingDown } from 'lucide-react';
import { ReactNode } from 'react';

interface SurplusDeficitProps {
  demandGW: number;
  generationGW: number;
  surplusGW: number;
  provenance?: ReactNode;
}

export function SurplusDeficit({ demandGW, generationGW, surplusGW, provenance }: SurplusDeficitProps) {
  const isSurplus = surplusGW >= 0;
  const absSurplus = Math.abs(surplusGW);

  // Bar: how much of generation is demand (or vice versa)
  const demandPct  = Math.min((demandGW / Math.max(generationGW, demandGW)) * 100, 100);
  const genPct     = Math.min((generationGW / Math.max(generationGW, demandGW)) * 100, 100);

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">
          Demand / Supply
        </span>
        <div className="flex items-center gap-2">
          {provenance}
          <Zap className="w-4 h-4 text-amber-400" />
        </div>
      </div>

      {/* Main numbers */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <p className="text-slate-500 text-xs mb-0.5">Demand</p>
          <p className="text-blue-400 text-2xl font-bold font-mono">{demandGW.toFixed(1)}</p>
          <p className="text-slate-500 text-xs">GW</p>
        </div>
        <div>
          <p className="text-slate-500 text-xs mb-0.5">Generation</p>
          <p className="text-green-400 text-2xl font-bold font-mono">{generationGW.toFixed(1)}</p>
          <p className="text-slate-500 text-xs">GW</p>
        </div>
      </div>

      {/* Stacked bar */}
      <div className="relative h-4 bg-slate-700 rounded-full overflow-hidden mb-1">
        <div
          className="absolute left-0 top-0 h-full bg-blue-500/70 rounded-l-full"
          style={{ width: `${demandPct}%` }}
        />
        <div
          className="absolute left-0 top-0 h-full bg-green-500 rounded-full opacity-50"
          style={{ width: `${genPct}%` }}
        />
      </div>
      <div className="flex justify-between text-xs font-mono text-slate-500">
        <span className="text-blue-400">Demand</span>
        <span className="text-green-400">Generation</span>
      </div>

      {/* Surplus / Deficit */}
      <div
        className={clsx(
          'flex items-center gap-2 mt-3 px-3 py-2 rounded-lg',
          isSurplus
            ? 'bg-green-500/10 border border-green-500/20'
            : 'bg-red-500/10 border border-red-500/20'
        )}
      >
        {isSurplus
          ? <TrendingUp className="w-4 h-4 text-green-400 shrink-0" />
          : <TrendingDown className="w-4 h-4 text-red-400 shrink-0" />
        }
        <div>
          <p className={clsx('font-bold font-mono text-lg', isSurplus ? 'text-green-400' : 'text-red-400')}>
            {isSurplus ? '+' : '-'}{absSurplus.toFixed(2)} GW
          </p>
          <p className="text-slate-500 text-xs">
            {isSurplus ? 'Surplus — excess being exported/stored' : 'Deficit — shortfall in supply'}
          </p>
        </div>
      </div>
    </div>
  );
}
