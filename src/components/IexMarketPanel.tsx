import { ReactNode } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { IexMarketSnapshot } from '../api/iex';

interface IexMarketPanelProps {
  snapshot: IexMarketSnapshot | null;
  loading: boolean;
  error: string | null;
  provenance?: ReactNode;
}

function formatPrice(value: number | null): string {
  return value === null ? 'N/A' : `Rs ${Math.round(value).toLocaleString('en-IN')}/MWh`;
}

function formatVolume(value: number | null): string {
  return value === null ? 'N/A' : `${value.toFixed(2)} MU`;
}

function shortPeriod(period: string): string {
  const match = period.match(/(\d{2}:\d{2})/);
  return match ? match[1] : period;
}

export function IexMarketPanel({ snapshot, loading, error, provenance }: IexMarketPanelProps) {
  const dam = snapshot?.dam ?? null;
  const rtm = snapshot?.rtm ?? null;

  const periodMap = new Map<string, { period: string; dam: number | null; rtm: number | null }>();
  for (const point of dam?.points ?? []) {
    periodMap.set(point.period, { period: point.period, dam: point.mcp, rtm: null });
  }
  for (const point of rtm?.points ?? []) {
    const existing = periodMap.get(point.period);
    if (existing) {
      existing.rtm = point.mcp;
      periodMap.set(point.period, existing);
    } else {
      periodMap.set(point.period, { period: point.period, dam: null, rtm: point.mcp });
    }
  }
  const chartData = Array.from(periodMap.values()).map((row) => ({
    ...row,
    time: shortPeriod(row.period),
  }));

  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-800/60 p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
          IEX Market Snapshot (Live Web Feed)
        </h2>
        {provenance}
      </div>
      <p className="text-xs text-slate-400">
        Source pages: IEX DAM and RTM market snapshot pages. Values are parsed from public live webpage data.
      </p>

      {error && (
        <div className="mt-3 rounded border border-red-500/30 bg-red-500/10 p-2 text-xs text-red-300">{error}</div>
      )}

      {loading && !snapshot ? (
        <p className="mt-3 text-xs text-slate-400">Loading IEX market data...</p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-slate-700/60 bg-slate-900/40 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-blue-300">DAM</p>
              <div className="mt-2 grid grid-cols-2 gap-y-1 text-xs">
                <span className="text-slate-500">Latest</span>
                <span className="text-right font-mono text-slate-200">{formatPrice(dam?.summary.latestPriceMWh ?? null)}</span>
                <span className="text-slate-500">Avg</span>
                <span className="text-right font-mono text-slate-200">{formatPrice(dam?.summary.avgPriceMWh ?? null)}</span>
                <span className="text-slate-500">Max</span>
                <span className="text-right font-mono text-amber-300">{formatPrice(dam?.summary.maxPriceMWh ?? null)}</span>
                <span className="text-slate-500">Min</span>
                <span className="text-right font-mono text-green-300">{formatPrice(dam?.summary.minPriceMWh ?? null)}</span>
                <span className="text-slate-500">Volume</span>
                <span className="text-right font-mono text-slate-200">{formatVolume(dam?.summary.totalVolumeMU ?? null)}</span>
              </div>
            </div>

            <div className="rounded-lg border border-slate-700/60 bg-slate-900/40 p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-orange-300">RTM</p>
              <div className="mt-2 grid grid-cols-2 gap-y-1 text-xs">
                <span className="text-slate-500">Latest</span>
                <span className="text-right font-mono text-slate-200">{formatPrice(rtm?.summary.latestPriceMWh ?? null)}</span>
                <span className="text-slate-500">Avg</span>
                <span className="text-right font-mono text-slate-200">{formatPrice(rtm?.summary.avgPriceMWh ?? null)}</span>
                <span className="text-slate-500">Max</span>
                <span className="text-right font-mono text-amber-300">{formatPrice(rtm?.summary.maxPriceMWh ?? null)}</span>
                <span className="text-slate-500">Min</span>
                <span className="text-right font-mono text-green-300">{formatPrice(rtm?.summary.minPriceMWh ?? null)}</span>
                <span className="text-slate-500">Volume</span>
                <span className="text-right font-mono text-slate-200">{formatVolume(rtm?.summary.totalVolumeMU ?? null)}</span>
              </div>
            </div>
          </div>

          <div className="mt-4">
            <p className="mb-2 text-xs text-slate-500">
              Combined traded volume (DAM + RTM):{' '}
              <span className="font-mono text-slate-300">{formatVolume(snapshot?.combinedVolumeMU ?? null)}</span>
            </p>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 4, right: 8, left: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="time" tick={{ fill: '#94a3b8', fontSize: 10 }} interval={5} tickLine={false} />
                  <YAxis
                    tick={{ fill: '#94a3b8', fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `Rs ${Math.round(v / 1000)}k`}
                    width={46}
                  />
                  <Tooltip
                    formatter={(value: number) => [`Rs ${Math.round(value).toLocaleString('en-IN')}/MWh`, '']}
                    labelFormatter={(label) => `${label} IST`}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                  <Line type="monotone" dataKey="dam" name="DAM MCP" stroke="#60a5fa" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="rtm" name="RTM MCP" stroke="#fb923c" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
