import { useCallback } from 'react';
import { useGridData } from './hooks/useGridData';
import { useNppOperationsData } from './hooks/useNppOperationsData';
import { useIexMarketData } from './hooks/useIexMarketData';
import { Header } from './components/Header';
import { MetricCard } from './components/MetricCard';
import { GenerationMix } from './components/GenerationMix';
import { ForecastChart } from './components/ForecastChart';
import { SurplusDeficit } from './components/SurplusDeficit';
import { Footer } from './components/Footer';
import { Zap, Sun, Wind, Flame } from 'lucide-react';
import { DataProvenanceBadge } from './components/DataProvenanceBadge';
import { NppOperationsPanel } from './components/NppOperationsPanel';
import { IexMarketPanel } from './components/IexMarketPanel';

export default function App() {
  const { data, lastUpdated, isLive, setIsLive, refresh, source, error } = useGridData();
  const {
    regions,
    states,
    plants,
    loading: opsLoading,
    error: opsError,
    refresh: refreshOperations,
  } = useNppOperationsData(isLive);
  const { snapshot: iexMarket, loading: iexLoading, error: iexError, refresh: refreshIex } = useIexMarketData(isLive);
  const gridBadge = <DataProvenanceBadge kind="live" label="NPP live" />;
  const opsBadge = <DataProvenanceBadge kind="live" label="NPP dashboard endpoints" />;
  const iexBadge = <DataProvenanceBadge kind="live" label="IEX live webpage feed" />;
  const refreshAll = useCallback(() => {
    refresh();
    refreshOperations();
    refreshIex();
  }, [refresh, refreshOperations, refreshIex]);

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-900 text-white font-['Inter',sans-serif]">
        <Header
          lastUpdated={lastUpdated}
          isLive={isLive}
          source={source}
          error={error}
          onToggleLive={() => setIsLive(v => !v)}
          onRefresh={refreshAll}
        />
        <main className="mx-auto max-w-screen-2xl px-4 py-8">
          <div className="rounded-xl border border-slate-700/50 bg-slate-800/60 p-5 text-sm text-slate-300">
            Waiting for National Power Portal live data. No simulated fallback is used.
          </div>
        </main>
      </div>
    );
  }

  const solarSource = data.sources.find(s => s.fuel === 'solar');
  const windSource = data.sources.find(s => s.fuel === 'wind');
  const coalSource = data.sources.find(s => s.fuel === 'coal');

  return (
    <div className="min-h-screen bg-slate-900 text-white font-['Inter',sans-serif]">
      <Header
        lastUpdated={lastUpdated}
        isLive={isLive}
        source={source}
        error={error}
        onToggleLive={() => setIsLive(v => !v)}
        onRefresh={refreshAll}
      />

      <main className="mx-auto max-w-screen-2xl space-y-6 px-4 py-6">
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <MetricCard
            label="Total Demand"
            value={data.totalDemandGW.toFixed(1)}
            unit="GW"
            subtext="NPP demand met"
            icon={<Zap className="h-4 w-4" />}
            accent="blue"
          />
          <MetricCard
            label="Total Generation"
            value={data.totalGenerationGW.toFixed(1)}
            unit="GW"
            subtext="Fuel-wise NPP generation"
            icon={<Zap className="h-4 w-4" />}
            accent="green"
          />
          <MetricCard
            label="Solar"
            value={solarSource?.generationGW.toFixed(1) ?? '-'}
            unit="GW"
            icon={<Sun className="h-4 w-4" />}
            accent="orange"
          />
          <MetricCard
            label="Wind"
            value={windSource?.generationGW.toFixed(1) ?? '-'}
            unit="GW"
            icon={<Wind className="h-4 w-4" />}
            accent="green"
          />
          <MetricCard
            label="Thermal"
            value={coalSource?.generationGW.toFixed(1) ?? '-'}
            unit="GW"
            icon={<Flame className="h-4 w-4" />}
            accent="amber"
          />
          <MetricCard
            label="Renewables"
            value={data.renewablePercent}
            unit="%"
            subtext="from live generation mix"
            accent="green"
          />
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <SurplusDeficit
            demandGW={data.totalDemandGW}
            generationGW={data.totalGenerationGW}
            surplusGW={data.surplusGW}
            provenance={gridBadge}
          />
          <GenerationMix sources={data.sources} totalGW={data.totalGenerationGW} provenance={gridBadge} />
        </section>

        <section>
          <ForecastChart points={data.history24h} provenance={gridBadge} />
        </section>

        <section>
          <IexMarketPanel snapshot={iexMarket} loading={iexLoading} error={iexError} provenance={iexBadge} />
        </section>

        <section>
          <NppOperationsPanel
            regions={regions}
            states={states}
            plants={plants}
            loading={opsLoading}
            error={opsError}
            provenance={opsBadge}
          />
        </section>

        <section className="rounded-xl border border-slate-700/50 bg-slate-800/60 p-4 text-xs text-slate-400">
          <p className="font-semibold uppercase tracking-wider text-slate-300">Not shown intentionally</p>
          <p className="mt-1">
            Carbon intensity and weather-based day-ahead forecast are hidden because this app currently has no reliable
            free real-time API source for those panels.
          </p>
        </section>
      </main>

      <Footer source={source} primarySource="npp" />
    </div>
  );
}
