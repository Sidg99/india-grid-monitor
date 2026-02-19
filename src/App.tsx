import { useGridData } from './hooks/useGridData';
import { useMarketData } from './hooks/useMarketData';
import { Header } from './components/Header';
import { MetricCard } from './components/MetricCard';
import { GenerationMix } from './components/GenerationMix';
import { ForecastChart } from './components/ForecastChart';
import { CarbonIntensity } from './components/CarbonIntensity';
import { RegionalBreakdown } from './components/RegionalBreakdown';
import { InstalledCapacity } from './components/InstalledCapacity';
import { SurplusDeficit } from './components/SurplusDeficit';
import { MarketOverview } from './components/MarketOverview';
import { Footer } from './components/Footer';
import { Zap, Sun, Wind, Flame } from 'lucide-react';

export default function App() {
  const { data, lastUpdated, isLive, setIsLive, refresh, source, error } = useGridData();
  const { market } = useMarketData();

  const solarSource = data.sources.find(s => s.fuel === 'solar');
  const windSource  = data.sources.find(s => s.fuel === 'wind');
  const coalSource  = data.sources.find(s => s.fuel === 'coal');

  return (
    <div className="min-h-screen bg-slate-900 text-white font-['Inter',sans-serif]">
      <Header
        lastUpdated={lastUpdated}
        isLive={isLive}
        source={source}
        error={error}
        onToggleLive={() => setIsLive(v => !v)}
        onRefresh={refresh}
      />

      <main className="max-w-screen-2xl mx-auto px-4 py-6 space-y-6">

        {/* ── Row 1: Key metric cards ─────────────────────────────────────── */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <MetricCard
            label="Total Demand"
            value={data.totalDemandGW.toFixed(1)}
            unit="GW"
            subtext="All-India consumption"
            icon={<Zap className="w-4 h-4" />}
            accent="blue"
          />
          <MetricCard
            label="Total Generation"
            value={data.totalGenerationGW.toFixed(1)}
            unit="GW"
            subtext="Gross generation"
            icon={<Zap className="w-4 h-4" />}
            accent="green"
          />
          <MetricCard
            label="Solar"
            value={solarSource?.generationGW.toFixed(1) ?? '—'}
            unit="GW"
            subtext={`of ${solarSource?.installedGW} GW installed`}
            icon={<Sun className="w-4 h-4" />}
            accent="orange"
          />
          <MetricCard
            label="Wind"
            value={windSource?.generationGW.toFixed(1) ?? '—'}
            unit="GW"
            subtext={`of ${windSource?.installedGW} GW installed`}
            icon={<Wind className="w-4 h-4" />}
            accent="green"
          />
          <MetricCard
            label="Coal"
            value={coalSource?.generationGW.toFixed(1) ?? '—'}
            unit="GW"
            subtext={`of ${coalSource?.installedGW} GW installed`}
            icon={<Flame className="w-4 h-4" />}
            accent="amber"
          />
          <MetricCard
            label="Renewables"
            value={data.renewablePercent}
            unit="%"
            subtext="of current generation"
            accent="green"
          />
        </section>

        {/* ── Row 2: Carbon + Surplus ─────────────────────────────────────── */}
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <CarbonIntensity
            carbonIntensity={data.carbonIntensity}
            renewablePercent={data.renewablePercent}
          />
          <SurplusDeficit
            demandGW={data.totalDemandGW}
            generationGW={data.totalGenerationGW}
            surplusGW={data.surplusGW}
          />
        </section>

        {/* ── Row 3: Generation Mix + Installed Capacity ─────────────────── */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <GenerationMix sources={data.sources} totalGW={data.totalGenerationGW} />
          <InstalledCapacity sources={data.sources} />
        </section>

        {/* ── Row 4: Solar/Wind forecast ──────────────────────────────────── */}
        <section>
          <ForecastChart
            history={data.history24h}
            forecast={data.forecast24h}
            nowTimestamp={data.timestamp.getTime()}
          />
        </section>

        {/* ── Row 5: Regional breakdown ───────────────────────────────────── */}
        <section>
          <RegionalBreakdown regions={data.regions} />
        </section>

        {/* ── Row 6: Wholesale market ──────────────────────────────────────── */}
        <section>
          <MarketOverview market={market} />
        </section>

      </main>

      <Footer source={source} />
    </div>
  );
}
