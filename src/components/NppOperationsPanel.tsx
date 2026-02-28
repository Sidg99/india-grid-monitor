import { ReactNode } from 'react';
import { NppPlantOperationalRow, NppRegionOperationalRow, NppStateOperationalRow } from '../api/npp';

interface NppOperationsPanelProps {
  regions: NppRegionOperationalRow[];
  states: NppStateOperationalRow[];
  plants: NppPlantOperationalRow[];
  loading: boolean;
  error: string | null;
  provenance?: ReactNode;
}

function formatGW(value: number | null): string {
  return value === null ? 'N/A' : `${value.toFixed(1)} GW`;
}

function formatPercent(value: number | null): string {
  return value === null ? 'N/A' : `${value.toFixed(1)}%`;
}

function formatDate(value: Date | null): string {
  if (!value) return 'N/A';
  return value.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function NppOperationsPanel({
  regions,
  states,
  plants,
  loading,
  error,
  provenance,
}: NppOperationsPanelProps) {
  return (
    <div className="rounded-xl border border-slate-700/50 bg-slate-800/60 p-4">
      <div className="mb-2 flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-300">
          Regional and State Operations
        </h2>
        {provenance}
      </div>
      <p className="text-xs text-slate-400">
        Source: NPP dashboard endpoints (`getAllStateWithZone`, `getStateCpt`). Values are operational capacity
        indicators, not dispatch demand/generation.
      </p>

      {error && (
        <div className="mt-3 rounded border border-red-500/30 bg-red-500/10 p-2 text-xs text-red-300">{error}</div>
      )}

      {loading && regions.length === 0 && states.length === 0 ? (
        <p className="mt-3 text-xs text-slate-400">Loading regional and state operational metrics...</p>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {regions.map((region) => (
              <div key={region.zoneId} className="rounded-lg border border-slate-700/60 bg-slate-900/40 p-3">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-200">{region.zoneName}</p>
                  <span className="rounded border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] text-sky-300">
                    {region.rldc}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                  <span className="text-slate-500">Installed</span>
                  <span className="text-right font-mono text-slate-200">{formatGW(region.metrics.installedGW)}</span>
                  <span className="text-slate-500">Online</span>
                  <span className="text-right font-mono text-green-300">{formatGW(region.metrics.onlineGW)}</span>
                  <span className="text-slate-500">Maintenance</span>
                  <span className="text-right font-mono text-amber-300">
                    {formatGW(region.metrics.underMaintenanceGW)}
                  </span>
                  <span className="text-slate-500">Unscheduled</span>
                  <span className="text-right font-mono text-red-300">{formatGW(region.metrics.unscheduledGW)}</span>
                </div>
                <p className="mt-2 text-[10px] text-slate-500">Reported: {formatDate(region.reportingDate)}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[900px] text-xs">
              <thead>
                <tr className="border-b border-slate-700 text-left text-slate-400">
                  <th className="pb-2 pr-3 font-medium">State</th>
                  <th className="px-3 pb-2 font-medium">Zone</th>
                  <th className="px-3 pb-2 font-medium">RLDC</th>
                  <th className="px-3 pb-2 text-right font-medium">Installed</th>
                  <th className="px-3 pb-2 text-right font-medium">Online</th>
                  <th className="px-3 pb-2 text-right font-medium">Maintenance</th>
                  <th className="px-3 pb-2 text-right font-medium">Unscheduled</th>
                  <th className="px-3 pb-2 text-right font-medium">RES Installed</th>
                  <th className="px-3 pb-2 font-medium">SLDC Layer</th>
                </tr>
              </thead>
              <tbody>
                {states.map((state) => (
                  <tr key={state.stateId} className="border-b border-slate-700/40 text-slate-300">
                    <td className="py-2 pr-3 font-medium text-slate-200">{state.stateName}</td>
                    <td className="px-3 py-2">{state.zoneName}</td>
                    <td className="px-3 py-2 text-sky-300">{state.rldc}</td>
                    <td className="px-3 py-2 text-right font-mono">{formatGW(state.metrics.installedGW)}</td>
                    <td className="px-3 py-2 text-right font-mono text-green-300">{formatGW(state.metrics.onlineGW)}</td>
                    <td className="px-3 py-2 text-right font-mono text-amber-300">
                      {formatGW(state.metrics.underMaintenanceGW)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-red-300">
                      {formatGW(state.metrics.unscheduledGW)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-emerald-300">
                      {formatPercent(state.metrics.renewableInstalledPercent)}
                    </td>
                    <td className="px-3 py-2 text-slate-400">{state.sldc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-5">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-300">
              Plant Monitoring Gap (Top 40 by Installed vs Monitored)
            </h3>
            <p className="mt-1 text-[11px] text-slate-500">
              Source: NPP `station_details` in `getBMapData?ID=IND`. Gap = Installed - Monitored.
            </p>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full min-w-[980px] text-xs">
                <thead>
                  <tr className="border-b border-slate-700 text-left text-slate-400">
                    <th className="pb-2 pr-3 font-medium">Plant</th>
                    <th className="px-3 pb-2 font-medium">State</th>
                    <th className="px-3 pb-2 font-medium">Zone</th>
                    <th className="px-3 pb-2 font-medium">Fuel</th>
                    <th className="px-3 pb-2 text-right font-medium">Installed</th>
                    <th className="px-3 pb-2 text-right font-medium">Monitored</th>
                    <th className="px-3 pb-2 text-right font-medium">Gap</th>
                    <th className="px-3 pb-2 text-right font-medium">Monitoring %</th>
                    <th className="px-3 pb-2 font-medium">Operator</th>
                  </tr>
                </thead>
                <tbody>
                  {plants.slice(0, 40).map((plant, idx) => (
                    <tr
                      key={`${plant.stationId ?? idx}-${plant.stationName}`}
                      className="border-b border-slate-700/30 text-slate-300"
                    >
                      <td className="py-2 pr-3 font-medium text-slate-200">{plant.stationName}</td>
                      <td className="px-3 py-2">{plant.stateName}</td>
                      <td className="px-3 py-2">{plant.zoneName}</td>
                      <td className="px-3 py-2">{plant.fuelType}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatGW(plant.installedGW)}</td>
                      <td className="px-3 py-2 text-right font-mono text-green-300">{formatGW(plant.monitoredGW)}</td>
                      <td className="px-3 py-2 text-right font-mono text-amber-300">{formatGW(plant.monitoringGapGW)}</td>
                      <td className="px-3 py-2 text-right font-mono">{formatPercent(plant.monitoringPercent)}</td>
                      <td className="px-3 py-2 text-slate-400">{plant.organization}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
