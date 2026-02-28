const IEX_BASE = '/iex-api';

const DAM_SNAPSHOT_PATH = '/market-data/day-ahead-market/market-snapshot';
const RTM_SNAPSHOT_PATH = '/market-data/real-time-market/market-snapshot';

interface IexReportRow {
  date?: string;
  period?: string;
  mcp?: string | number | null;
  final_scheduled_volume?: string | number | null;
}

interface IexSummary {
  latestPriceMWh: number | null;
  latestPeriod: string | null;
  avgPriceMWh: number | null;
  maxPriceMWh: number | null;
  minPriceMWh: number | null;
  totalVolumeMU: number | null;
}

export interface IexPeriodPoint {
  date: string | null;
  period: string;
  mcp: number | null;
  volumeMWh: number | null;
}

export interface IexMarketDataset {
  product: 'DAM' | 'RTM';
  sourcePath: string;
  points: IexPeriodPoint[];
  summary: IexSummary;
}

export interface IexMarketSnapshot {
  generatedAt: Date;
  dam: IexMarketDataset | null;
  rtm: IexMarketDataset | null;
  combinedVolumeMU: number | null;
}

function parseNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value !== 'string') return null;
  const cleaned = value.replace(/,/g, '').trim();
  if (!cleaned.length) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function extractReportRows(html: string): IexReportRow[] {
  const normalized = html.replace(/\\"/g, '"').replace(/\\n/g, '');
  const match =
    normalized.match(/"reportData":\{"records":(\[.*?\])\}\s*,\s*"searchParams"/s) ??
    normalized.match(/"reportData":\{"records":(\[.*?\])\s*,\s*"searchParams"/s);
  if (match?.[1]) {
    return JSON.parse(match[1]) as IexReportRow[];
  }
  return [];
}

function extractSummaryRows(html: string): IexReportRow[] {
  const normalized = html.replace(/\\"/g, '"').replace(/\\n/g, '');
  const match = normalized.match(/"summaryRecord":\{"records":(\[.*?\])\}/s);
  if (match?.[1]) {
    return JSON.parse(match[1]) as IexReportRow[];
  }
  return [];
}

function periodStartMinutes(period: string): number {
  const match = period.match(/(\d{2}):(\d{2})/);
  if (!match) return -1;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function parseIexMarketPage(
  html: string,
  product: 'DAM' | 'RTM',
  sourcePath: string,
): IexMarketDataset | null {
  const records = extractReportRows(html);
  if (!records.length) return null;

  const points = records
    .map((row): IexPeriodPoint | null => {
      const period = typeof row.period === 'string' ? row.period.trim() : '';
      if (!period.length) return null;
      return {
        date: typeof row.date === 'string' ? row.date : null,
        period,
        mcp: parseNumber(row.mcp),
        volumeMWh: parseNumber(row.final_scheduled_volume),
      };
    })
    .filter((row): row is IexPeriodPoint => row !== null)
    .sort((a, b) => periodStartMinutes(a.period) - periodStartMinutes(b.period));

  if (!points.length) return null;

  const summaryRows = extractSummaryRows(html);
  const totalRow = summaryRows.find((row) => typeof row.period === 'string' && row.period.includes('Total'));
  const avgRow = summaryRows.find((row) => typeof row.period === 'string' && row.period.includes('Avg'));
  const minRow = summaryRows.find((row) => typeof row.period === 'string' && row.period.includes('Min'));
  const maxRow = summaryRows.find((row) => typeof row.period === 'string' && row.period.includes('Max'));

  const latestPoint = [...points].reverse().find((point) => point.mcp !== null) ?? points[points.length - 1];
  const weightedFallbackAvg = (() => {
    const withBoth = points.filter((p) => p.mcp !== null && p.volumeMWh !== null) as Array<
      IexPeriodPoint & { mcp: number; volumeMWh: number }
    >;
    const totalVol = withBoth.reduce((sum, p) => sum + p.volumeMWh, 0);
    if (!totalVol) return null;
    return withBoth.reduce((sum, p) => sum + p.mcp * p.volumeMWh, 0) / totalVol;
  })();

  const totalVolumeMWh =
    parseNumber(totalRow?.final_scheduled_volume) ??
    points.reduce((sum, point) => sum + (point.volumeMWh ?? 0), 0);

  return {
    product,
    sourcePath,
    points,
    summary: {
      latestPriceMWh: latestPoint.mcp,
      latestPeriod: latestPoint.period,
      avgPriceMWh: parseNumber(avgRow?.mcp) ?? weightedFallbackAvg,
      maxPriceMWh:
        parseNumber(maxRow?.mcp) ??
        points.reduce((max, p) => (p.mcp !== null && p.mcp > max ? p.mcp : max), Number.NEGATIVE_INFINITY),
      minPriceMWh:
        parseNumber(minRow?.mcp) ??
        points.reduce((min, p) => (p.mcp !== null && p.mcp < min ? p.mcp : min), Number.POSITIVE_INFINITY),
      totalVolumeMU: totalVolumeMWh ? totalVolumeMWh / 1000 : null,
    },
  };
}

async function fetchIexHtml(path: string): Promise<string> {
  const res = await fetch(`${IEX_BASE}${path}`);
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`IEX page error ${res.status}: ${body}`);
  }
  return res.text();
}

function sanitizeSummaryValue(value: number | null): number | null {
  if (value === null || !Number.isFinite(value)) return null;
  return Math.round(value * 100) / 100;
}

export async function fetchIexMarketSnapshot(): Promise<IexMarketSnapshot> {
  const [damResult, rtmResult] = await Promise.allSettled([
    fetchIexHtml(DAM_SNAPSHOT_PATH),
    fetchIexHtml(RTM_SNAPSHOT_PATH),
  ]);

  const dam =
    damResult.status === 'fulfilled' ? parseIexMarketPage(damResult.value, 'DAM', DAM_SNAPSHOT_PATH) : null;
  const rtm =
    rtmResult.status === 'fulfilled' ? parseIexMarketPage(rtmResult.value, 'RTM', RTM_SNAPSHOT_PATH) : null;

  if (!dam && !rtm) {
    const damErr = damResult.status === 'rejected' ? String(damResult.reason) : 'DAM parse failed';
    const rtmErr = rtmResult.status === 'rejected' ? String(rtmResult.reason) : 'RTM parse failed';
    throw new Error(`DAM unavailable (${damErr}); RTM unavailable (${rtmErr})`);
  }

  if (dam) {
    dam.summary.avgPriceMWh = sanitizeSummaryValue(dam.summary.avgPriceMWh);
    dam.summary.maxPriceMWh = sanitizeSummaryValue(dam.summary.maxPriceMWh);
    dam.summary.minPriceMWh = sanitizeSummaryValue(dam.summary.minPriceMWh);
    dam.summary.latestPriceMWh = sanitizeSummaryValue(dam.summary.latestPriceMWh);
    dam.summary.totalVolumeMU = sanitizeSummaryValue(dam.summary.totalVolumeMU);
  }
  if (rtm) {
    rtm.summary.avgPriceMWh = sanitizeSummaryValue(rtm.summary.avgPriceMWh);
    rtm.summary.maxPriceMWh = sanitizeSummaryValue(rtm.summary.maxPriceMWh);
    rtm.summary.minPriceMWh = sanitizeSummaryValue(rtm.summary.minPriceMWh);
    rtm.summary.latestPriceMWh = sanitizeSummaryValue(rtm.summary.latestPriceMWh);
    rtm.summary.totalVolumeMU = sanitizeSummaryValue(rtm.summary.totalVolumeMU);
  }

  return {
    generatedAt: new Date(),
    dam,
    rtm,
    combinedVolumeMU: sanitizeSummaryValue((dam?.summary.totalVolumeMU ?? 0) + (rtm?.summary.totalVolumeMU ?? 0)),
  };
}
