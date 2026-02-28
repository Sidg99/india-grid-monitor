import { describe, expect, it } from 'vitest';
import { assembleSnapshot } from './mapToSnapshot';
import {
  EMCarbonIntensityLatest,
  EMElectricityMixLatest,
  EMHistoryPoint,
} from './electricityMaps';
import { utcToISTHHMM } from '../utils/time';

const breakdown = {
  nuclear: null,
  geothermal: null,
  biomass: null,
  coal: 100000,
  wind: 10000,
  solar: 10000,
  hydro: 10000,
  gas: 10000,
  oil: null,
  unknown: null,
  'hydro discharge': null,
  'battery discharge': null,
};

function makeMix(): EMElectricityMixLatest {
  return {
    zone: 'IN',
    datetime: '2026-02-28T10:00:00.000Z',
    updatedAt: '2026-02-28T10:05:00.000Z',
    powerConsumptionBreakdown: breakdown,
    powerProductionBreakdown: breakdown,
    fossilFreePercentage: 30,
    renewablePercentage: 25,
    powerConsumptionTotal: 210000,
    powerProductionTotal: 220000,
    isEstimated: false,
  };
}

function makeCarbon(): EMCarbonIntensityLatest {
  return {
    zone: 'IN',
    datetime: '2026-02-28T10:00:00.000Z',
    carbonIntensity: 540,
    isEstimated: false,
  };
}

describe('assembleSnapshot', () => {
  it('matches EM demand to Open-Meteo points by nearest timestamp', () => {
    const emHistory: EMHistoryPoint[] = [
      {
        zone: 'IN',
        datetime: '2026-02-27T10:00:00.000Z',
        powerConsumptionBreakdown: breakdown,
        powerProductionBreakdown: breakdown,
        fossilFreePercentage: 30,
        renewablePercentage: 25,
        powerConsumptionTotal: 110000,
        powerProductionTotal: 120000,
        isEstimated: false,
      },
      {
        zone: 'IN',
        datetime: '2026-02-28T10:00:00.000Z',
        powerConsumptionBreakdown: breakdown,
        powerProductionBreakdown: breakdown,
        fossilFreePercentage: 30,
        renewablePercentage: 25,
        powerConsumptionTotal: 210000,
        powerProductionTotal: 220000,
        isEstimated: false,
      },
    ];

    const targetTs = Date.parse('2026-02-28T10:00:00.000Z');
    const snapshot = assembleSnapshot(
      makeMix(),
      makeCarbon(),
      emHistory,
      [],
      [],
      {
        history: [
          {
            time: utcToISTHHMM(targetTs),
            timestamp: targetTs,
            solarGW: 0,
            windGW: 0,
            demandGW: 0,
          },
        ],
        forecast: [],
      },
    );

    expect(snapshot.history24h).toHaveLength(1);
    expect(snapshot.history24h[0].demandGW).toBe(210);
  });
});
