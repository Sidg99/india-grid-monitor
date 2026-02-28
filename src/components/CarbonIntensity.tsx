import clsx from 'clsx';
import { Leaf } from 'lucide-react';
import { ReactNode } from 'react';

interface CarbonIntensityProps {
  carbonIntensity: number; // gCO2/kWh
  renewablePercent: number;
  provenance?: ReactNode;
}

function intensityLabel(ci: number): { label: string; accent: string; bg: string } {
  if (ci < 300) return { label: 'Very Low',  accent: 'text-green-400',  bg: 'bg-green-500/20' };
  if (ci < 450) return { label: 'Low',        accent: 'text-lime-400',   bg: 'bg-lime-500/20' };
  if (ci < 600) return { label: 'Moderate',   accent: 'text-amber-400',  bg: 'bg-amber-500/20' };
  if (ci < 700) return { label: 'High',       accent: 'text-orange-400', bg: 'bg-orange-500/20' };
  return              { label: 'Very High',  accent: 'text-red-400',    bg: 'bg-red-500/20' };
}

export function CarbonIntensity({ carbonIntensity, renewablePercent, provenance }: CarbonIntensityProps) {
  const { label, accent, bg } = intensityLabel(carbonIntensity);

  // Bar: scale 0–900 gCO2/kWh
  const barPct = Math.min((carbonIntensity / 900) * 100, 100);

  // Gradient stops for the colour bar
  const barColor =
    carbonIntensity < 300 ? '#22c55e' :
    carbonIntensity < 450 ? '#84cc16' :
    carbonIntensity < 600 ? '#f59e0b' :
    carbonIntensity < 700 ? '#f97316' : '#ef4444';

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">
          Carbon Intensity
        </span>
        <div className="flex items-center gap-2">
          {provenance}
          <span className={clsx('text-xs font-semibold px-2 py-0.5 rounded-full', accent, bg)}>
            {label}
          </span>
        </div>
      </div>

      <div className={clsx('text-4xl font-bold font-mono mb-1', accent)}>
        {carbonIntensity}
        <span className="text-slate-400 text-sm ml-1">gCO₂/kWh</span>
      </div>

      <div className="h-2.5 bg-slate-700 rounded-full overflow-hidden mt-3 mb-1">
        <div
          className="h-full rounded-full transition-all duration-700"
          style={{ width: `${barPct}%`, backgroundColor: barColor }}
        />
      </div>
      <div className="flex justify-between text-slate-600 text-xs font-mono">
        <span>0</span>
        <span>450</span>
        <span>900</span>
      </div>

      <div className="flex items-center gap-1.5 mt-3">
        <Leaf className="w-3.5 h-3.5 text-green-500" />
        <span className="text-slate-400 text-xs">
          <span className="text-green-400 font-semibold font-mono">{renewablePercent}%</span>
          {' '}renewable generation right now
        </span>
      </div>
    </div>
  );
}
