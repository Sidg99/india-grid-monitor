import { format } from 'date-fns';
import { Activity, RefreshCw, Pause, Play, AlertTriangle, Wifi } from 'lucide-react';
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

const sourceConfig: Record<DataSource, { label: string; icon: React.ReactNode }> = {
  live: { label: 'LIVE', icon: <Wifi className="h-3.5 w-3.5 text-green-400" /> },
  loading: { label: 'LOADING...', icon: <RefreshCw className="h-3.5 w-3.5 animate-spin text-blue-400" /> },
  error: { label: 'API ERROR', icon: <AlertTriangle className="h-3.5 w-3.5 text-red-400" /> },
};

export function Header({ lastUpdated, isLive, source, error, onToggleLive, onRefresh }: HeaderProps) {
  const cfg = sourceConfig[source];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-700/60 bg-slate-900/80 backdrop-blur">
      <div className="mx-auto flex max-w-screen-2xl items-center gap-4 px-4 py-3">
        <div className="min-w-0 flex items-center gap-2">
          <Activity className="h-5 w-5 shrink-0 text-orange-400" />
          <span className="text-lg font-bold leading-tight tracking-tight text-white">India Grid Monitor</span>
          <span className="ml-1 hidden text-sm text-slate-500 sm:inline">/ NPP real-time dashboard</span>
        </div>

        <div className="flex-1" />

        <div className="flex items-center gap-1.5 text-xs">
          {cfg.icon}
          <span
            className={clsx('hidden font-semibold sm:inline', {
              'text-green-400': source === 'live',
              'text-blue-400': source === 'loading',
              'text-red-400': source === 'error',
            })}
          >
            {cfg.label}
          </span>
          {source === 'error' && error && (
            <span className="hidden max-w-[260px] truncate text-[10px] text-red-500 md:inline" title={error}>
              | {error}
            </span>
          )}
        </div>

        <span className="hidden font-mono text-xs text-slate-500 md:block">{format(lastUpdated, 'HH:mm:ss')}</span>

        <button
          onClick={onToggleLive}
          title={isLive ? 'Pause updates' : 'Resume updates'}
          className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-700 hover:text-white"
        >
          {isLive ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>

        <button
          onClick={onRefresh}
          title="Refresh now"
          className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-700 hover:text-white"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
