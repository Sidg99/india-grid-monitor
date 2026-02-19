import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from 'recharts';
import { TrendingUp, FlaskConical } from 'lucide-react';
import { MarketData, MarketSegment } from '../types';

interface Props {
  market: MarketData;
}

interface SegmentCardProps {
  label: string;
  description: string;
  segment: MarketSegment;
  accent: string;
}

function SegmentCard({ label, description, segment, accent }: SegmentCardProps) {
  return (
    <div className={`bg-slate-800 rounded-xl p-4 border border-slate-700`}>
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className={`text-xs font-semibold tracking-widest uppercase ${accent}`}>{label}</p>
          <p className="text-slate-400 text-xs mt-0.5">{description}</p>
        </div>
        <span className={`text-xs px-2 py-0.5 rounded-full bg-slate-700 ${accent}`}>
          {segment.percentOfDemand.toFixed(1)}% of demand
        </span>
      </div>

      <div className="flex items-end gap-4">
        <div>
          <p className="text-slate-400 text-xs">Current block</p>
          <p className="text-2xl font-bold text-white">
            ₹{segment.currentPriceMWh.toLocaleString('en-IN')}
            <span className="text-sm font-normal text-slate-400">/MWh</span>
          </p>
        </div>
        <div className="pb-0.5">
          <p className="text-slate-400 text-xs">Day avg</p>
          <p className="text-lg font-semibold text-slate-300">
            ₹{segment.avgPriceMWh.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-slate-700 flex justify-between text-xs">
        <span className="text-slate-400">Volume today</span>
        <span className="text-white font-medium">{segment.volumeTodayMU.toFixed(1)} MU</span>
      </div>
    </div>
  );
}

// Custom tooltip for the price chart
function PriceTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-800 border border-slate-600 rounded-lg p-2 text-xs">
      <p className="text-slate-300 font-medium mb-1">{label} IST</p>
      {payload.map((p: any) => (
        <p key={p.dataKey} style={{ color: p.color }}>
          {p.name}: ₹{Number(p.value).toLocaleString('en-IN')}/MWh
        </p>
      ))}
    </div>
  );
}

export function MarketOverview({ market }: Props) {
  const { dam, rtm, tam, totalVolumeMU, totalPercentOfDemand, hourlyPrices } = market;

  // DAM price range for Y-axis
  const allPrices = hourlyPrices.flatMap(p => [p.dam, p.rtm ?? 0]).filter(Boolean);
  const yMin = Math.floor(Math.min(...allPrices) / 1000) * 1000;
  const yMax = Math.ceil( Math.max(...allPrices) / 1000) * 1000;

  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-violet-400" />
          <h2 className="text-sm font-semibold text-white">Wholesale Electricity Market</h2>
          <span className="text-xs text-slate-400">(IEX)</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-400">
            Exchange serves{' '}
            <span className="text-violet-300 font-semibold">{totalPercentOfDemand.toFixed(1)}%</span>
            {' '}of demand &nbsp;·&nbsp;{' '}
            <span className="text-white font-medium">{totalVolumeMU.toFixed(0)} MU</span>
            {' '}traded today
          </span>
          <span className="flex items-center gap-1 text-xs text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full">
            <FlaskConical className="w-3 h-3" />
            Modelled · not live data
          </span>
        </div>
      </div>

      {/* Segment cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-5">
        <SegmentCard
          label="DAM"
          description="Day-Ahead Market"
          segment={dam}
          accent="text-blue-400"
        />
        <SegmentCard
          label="RTM"
          description="Real-Time Market (15 min)"
          segment={rtm}
          accent="text-orange-400"
        />
        <SegmentCard
          label="TAM"
          description="Term-Ahead Market"
          segment={tam}
          accent="text-violet-400"
        />
      </div>

      {/* 24-hour price chart */}
      <div>
        <p className="text-xs text-slate-400 mb-2 font-medium">
          Today's Market Clearing Price — IST (₹/MWh)
        </p>
        <ResponsiveContainer width="100%" height={200}>
          <LineChart data={hourlyPrices} margin={{ top: 4, right: 8, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis
              dataKey="time"
              tick={{ fill: '#94a3b8', fontSize: 10 }}
              interval={2}
              tickLine={false}
            />
            <YAxis
              domain={[yMin, yMax]}
              tick={{ fill: '#94a3b8', fontSize: 10 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={v => `₹${(v / 1000).toFixed(0)}k`}
              width={38}
            />
            <Tooltip content={<PriceTooltip />} />
            <Legend
              wrapperStyle={{ fontSize: '11px', color: '#94a3b8', paddingTop: '4px' }}
            />
            <Line
              type="monotone"
              dataKey="dam"
              name="DAM"
              stroke="#60a5fa"
              strokeWidth={2}
              dot={false}
              activeDot={{ r: 4 }}
            />
            <Line
              type="monotone"
              dataKey="rtm"
              name="RTM (actual)"
              stroke="#fb923c"
              strokeWidth={2}
              dot={false}
              connectNulls={false}
              activeDot={{ r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Context note */}
      <p className="text-xs text-slate-500 mt-3">
        Prices and volumes are modelled from IEX FY 2024-25 annual averages (CERC market monitoring
        report) — not live data. No free real-time API exists for Indian power exchange prices.
        ~95% of India's electricity moves through long-term PPAs outside the exchange entirely.
        Verify live figures at{' '}
        <a
          href="https://www.iexindia.com/market-data/day-ahead-market/market-snapshot"
          target="_blank"
          rel="noopener noreferrer"
          className="text-slate-400 underline hover:text-white"
        >
          IEX Market Snapshot
        </a>.
      </p>
    </div>
  );
}
