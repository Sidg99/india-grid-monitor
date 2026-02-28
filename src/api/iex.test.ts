import { describe, expect, it } from 'vitest';
import { parseIexMarketPage } from './iex';

const PAGE_FIXTURE = `
<script>
self.__next_f.push([1,"{\\"product\\":\\"real-time-market\\",\\"reportData\\":{\\"records\\":[{\\"date\\":\\"01-03-2026\\",\\"period\\":\\"00:00-00:15\\",\\"mcp\\":\\"3700.22\\",\\"final_scheduled_volume\\":\\"4375.41\\"},{\\"date\\":\\"01-03-2026\\",\\"period\\":\\"00:15-00:30\\",\\"mcp\\":\\"3780.99\\",\\"final_scheduled_volume\\":\\"5153.00\\"}]},\\"searchParams\\":{\\"interval\\":\\"ONE_FOURTH_HOUR\\"},\\"summaryRecord\\":{\\"records\\":[{\\"period\\":\\"Total (MWh)\\",\\"final_scheduled_volume\\":\\"9528.41\\",\\"mcp\\":null},{\\"period\\":\\"Avg (MW)\\",\\"final_scheduled_volume\\":\\"4764.20\\",\\"mcp\\":\\"3740.61\\"},{\\"period\\":\\"Max (MW)\\",\\"final_scheduled_volume\\":\\"5153.00\\",\\"mcp\\":\\"3780.99\\"},{\\"period\\":\\"Min (MW)\\",\\"final_scheduled_volume\\":\\"4375.41\\",\\"mcp\\":\\"3700.22\\"}]}}"]);
</script>
`;

describe('parseIexMarketPage', () => {
  it('extracts report rows and summary values from escaped next payload', () => {
    const parsed = parseIexMarketPage(PAGE_FIXTURE, 'RTM', '/market-data/real-time-market/market-snapshot');
    expect(parsed).not.toBeNull();
    expect(parsed?.points).toHaveLength(2);
    expect(parsed?.points[0].period).toBe('00:00-00:15');
    expect(parsed?.summary.latestPriceMWh).toBe(3780.99);
    expect(parsed?.summary.totalVolumeMU).toBeCloseTo(9.52841, 5);
    expect(parsed?.summary.avgPriceMWh).toBe(3740.61);
  });
});
