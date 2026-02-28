import { DataSource } from '../hooks/useGridData';

interface FooterProps {
  source: DataSource;
  primarySource?: 'npp';
}

export function Footer({ source }: FooterProps) {
  return (
    <footer className="mt-8 border-t border-slate-700/60 py-5 text-center text-xs text-slate-600">
      <p>
        {source === 'live' ? 'Live data source: ' : 'Data source status: '}
        <a
          href="https://npp.gov.in/dashBoard/gc-map-dashboard-meritchart"
          target="_blank"
          rel="noopener noreferrer"
          className="text-green-600 underline underline-offset-2 hover:text-slate-400"
        >
          National Power Portal (MERIT feed)
        </a>
      </p>
      <p className="mt-1">
        India Grid Monitor | real-data mode only | inspired by{' '}
        <a
          href="https://www.kilowatts.io"
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-2 hover:text-slate-400"
        >
          kilowatts.io
        </a>
      </p>
    </footer>
  );
}
