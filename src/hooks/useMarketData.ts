import { useState, useEffect, useCallback } from 'react';
import { MarketData } from '../types';
import { buildMarketSnapshot } from '../api/indiaMarkets';

// RTM clears every 15 minutes — refresh on the same cadence
const REFRESH_MS = 15 * 60 * 1000;

export function useMarketData() {
  const [market, setMarket] = useState<MarketData>(() => buildMarketSnapshot());

  const refresh = useCallback(() => {
    setMarket(buildMarketSnapshot());
  }, []);

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, REFRESH_MS);
    return () => clearInterval(id);
  }, [refresh]);

  return { market, refresh };
}
