import clsx from 'clsx';

interface FrequencyGaugeProps {
  frequencyHz: number;
}

/** Colour thresholds for Indian grid (target: 49.90–50.05 Hz) */
function freqColor(f: number): { text: string; bar: string; label: string } {
  if (f >= 49.90 && f <= 50.05) return { text: 'text-green-400',  bar: 'bg-green-500',  label: 'Normal' };
  if (f >= 49.70 && f <  49.90) return { text: 'text-amber-400',  bar: 'bg-amber-500',  label: 'Low' };
  if (f >  50.05 && f <= 50.20) return { text: 'text-amber-400',  bar: 'bg-amber-500',  label: 'High' };
  return                                { text: 'text-red-400',    bar: 'bg-red-500',    label: 'Alert' };
}

export function FrequencyGauge({ frequencyHz }: FrequencyGaugeProps) {
  const { text, bar, label } = freqColor(frequencyHz);

  // Map 49.5–50.5 Hz to 0–100%
  const pct = Math.min(Math.max(((frequencyHz - 49.5) / 1.0) * 100, 0), 100);
  const targetPct = ((50.0 - 49.5) / 1.0) * 100; // 50%

  return (
    <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">
          Grid Frequency
        </span>
        <span className={clsx('text-xs font-semibold px-2 py-0.5 rounded-full', {
          'bg-green-500/20 text-green-400': label === 'Normal',
          'bg-amber-500/20 text-amber-400': label === 'Low' || label === 'High',
          'bg-red-500/20 text-red-400': label === 'Alert',
        })}>
          {label}
        </span>
      </div>

      <div className={clsx('text-4xl font-bold font-mono mb-3', text)}>
        {frequencyHz.toFixed(3)}
        <span className="text-slate-400 text-lg ml-1">Hz</span>
      </div>

      {/* Frequency bar */}
      <div className="relative h-3 bg-slate-700 rounded-full overflow-hidden">
        {/* Target line at 50 Hz */}
        <div
          className="absolute top-0 w-0.5 h-full bg-white/30 z-10"
          style={{ left: `${targetPct}%` }}
        />
        <div
          className={clsx('h-full rounded-full transition-all duration-700', bar)}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex justify-between text-slate-600 text-xs font-mono mt-1">
        <span>49.5</span>
        <span className="text-slate-400">50.0</span>
        <span>50.5</span>
      </div>
      <p className="text-slate-500 text-xs mt-2">
        Target band: 49.90 – 50.05 Hz &nbsp;(India CEA regulation)
      </p>
    </div>
  );
}
