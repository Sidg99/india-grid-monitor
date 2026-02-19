export type FuelType =
  | 'coal'
  | 'gas'
  | 'nuclear'
  | 'hydro'
  | 'solar'
  | 'wind'
  | 'biomass'
  | 'small_hydro'
  | 'other';

export interface GenerationSource {
  fuel: FuelType;
  label: string;
  generationGW: number;      // current generation in GW
  installedGW: number;       // installed capacity in GW
  color: string;
  carbonIntensity: number;   // gCO2/kWh
  isRenewable: boolean;
}

export interface RegionData {
  id: string;
  name: string;
  shortName: string;
  demandGW: number;
  generationGW: number;
  surplus: number;           // positive = surplus, negative = deficit
  renewablePercent: number;
  states: string[];
  color: string;
  isSimulated: boolean;      // true = API had no data, fell back to simulation
}

export interface ForecastPoint {
  time: string;             // HH:mm format
  timestamp: number;
  solarGW: number;
  windGW: number;
  demandGW: number;
}

export interface GridSnapshot {
  timestamp: Date;
  frequencyHz: number;
  totalDemandGW: number;
  totalGenerationGW: number;
  surplusGW: number;
  carbonIntensity: number;   // gCO2/kWh
  renewablePercent: number;
  sources: GenerationSource[];
  regions: RegionData[];
  forecast24h: ForecastPoint[];
  history24h: ForecastPoint[];
}

export interface InterconnectorFlow {
  from: string;
  to: string;
  flowGW: number;            // positive = from→to, negative = reverse
}

export interface HourlyPrice {
  time: string;              // HH:00 IST
  dam: number;               // ₹/MWh
  rtm: number | null;        // null for future hours
}

export interface MarketSegment {
  currentPriceMWh: number;   // ₹/MWh — most recent cleared price
  avgPriceMWh: number;       // ₹/MWh — day average so far
  volumeTodayMU: number;     // Million Units traded today so far
  percentOfDemand: number;   // % of all-India demand served via this segment
}

export interface MarketData {
  dam: MarketSegment;
  rtm: MarketSegment;
  tam: MarketSegment;
  totalVolumeMU: number;       // DAM + RTM + TAM combined
  totalPercentOfDemand: number;
  hourlyPrices: HourlyPrice[];  // 24-hour DAM + RTM price curve for today
  isSimulated: boolean;
}
