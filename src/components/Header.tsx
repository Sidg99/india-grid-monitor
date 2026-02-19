import { format } from 'date-fns';
import { Activity, RefreshCw, Pause, Play, AlertTriangle, Wifi, WifiOff } from 'lucide-react';
import clsx from 'clsx';
import { DataSource } from '../hooks/useGridData';

interface HeaderProps {
  lastUpdated: Date;
  isLive: boolean;
  source: DataSource;
  error: string | null;
  onToggleLive: () => void;
  onRefresh: () => void;
}

const sourceConfig: Record<DataSource, { dot: string; label: string; icon: React.ReactNode }> = {
  live:       { dot: 'bg-green-500 animate-pulse', label: 'LIVE',       icon: <Wifi className="w-3.5 h-3.5 text-green-400" /> },
  simulation: { dot: 'bg-amber-500',               label: 'SIMULATED',  icon: <WifiOff className="w-3.5 h-3.5 text-amber-400" /> },
  loading:    { dot: 'bg-blue-500 animate-pulse',  label: 'LOADING…',   icon: <RefreshCw className="w-3.5 h-3.5 text-blue-400 animate-spin" /> },
  error:      { dot: 'bg-red-500',                 label: 'API ERROR',  icon: <AlertTriangle className="w-3.5 h-3.5 text-red-400" /> },
};

export function Header({ lastUpdated, isLive, source, error, onToggleLive, onRefresh }: HeaderProps) {
  const cfg = sourceConfig[source];

  return (
    <header className="border-b border-slate-700/60 bg-slate-900/80 backdrop-blur sticky top-0 z-30">
      <div className="max-w-screen-2xl mx-auto px-4 py-3 flex items-center gap-4">
        {/* Logo / Title */}
        <div className="flex items-center gap-2 min-w-0">
          <Activity className="w-5 h-5 text-orange-400 shrink-0" />
          <span className="font-bold text-white text-lg leading-tight tracking-tight">
            India Grid Monitor
          </span>
          <span className="hidden sm:inline text-slate-500 text-sm ml-1">
            / Live electricity dashboard
          </span>
        </div>

        <div className="flex-1" />

        {/* Source / status badge */}
        <div className="flex items-center gap-1.5 text-xs">
          {cfg.icon}
          <span
            className={clsx('font-semibold hidden sm:inline', {
              'text-green-400': source === 'live',
              'text-amber-400': source === 'simulation',
              'text-blue-400':  source === 'loading',
              'text-red-400':   source === 'error',
            })}
          >
            {cfg.label}
          </span>
          {source === 'error' && error && (
            <span
              className="text-red-500 text-[10px] max-w-[200px] truncate hidden md:inline"
              title={error}
            >
              — {error}
            </span>
          )}
        </div>

        {/* Last updated */}
        <span className="text-slate-500 text-xs font-mono hidden md:block">
          {format(lastUpdated, 'HH:mm:ss')}
        </span>

        {/* Pause / resume */}
        <button
          onClick={onToggleLive}
          title={isLive ? 'Pause updates' : 'Resume updates'}
          className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
        >
          {isLive ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>

        {/* Refresh */}
        <button
          onClick={onRefresh}
          title="Refresh now"
          className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
