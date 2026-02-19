import { ReactNode } from 'react';
import clsx from 'clsx';

interface MetricCardProps {
  label: string;
  value: string | number;
  unit?: string;
  subtext?: string;
  icon?: ReactNode;
  accent?: 'green' | 'amber' | 'red' | 'blue' | 'purple' | 'orange';
  className?: string;
}

const accentClasses: Record<string, string> = {
  green:  'text-green-400',
  amber:  'text-amber-400',
  red:    'text-red-400',
  blue:   'text-blue-400',
  purple: 'text-purple-400',
  orange: 'text-orange-400',
};

export function MetricCard({
  label, value, unit, subtext, icon, accent = 'blue', className,
}: MetricCardProps) {
  return (
    <div
      className={clsx(
        'bg-slate-800/60 border border-slate-700/50 rounded-xl p-4 flex flex-col gap-1',
        className
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-slate-400 text-xs font-medium uppercase tracking-wider">
          {label}
        </span>
        {icon && (
          <span className={clsx('opacity-70', accentClasses[accent])}>{icon}</span>
        )}
      </div>
      <div className="flex items-baseline gap-1 mt-1">
        <span className={clsx('text-3xl font-bold font-mono', accentClasses[accent])}>
          {value}
        </span>
        {unit && (
          <span className="text-slate-400 text-sm font-mono">{unit}</span>
        )}
      </div>
      {subtext && (
        <span className="text-slate-500 text-xs mt-0.5">{subtext}</span>
      )}
    </div>
  );
}
