import { DataSource } from '../hooks/useGridData';

interface FooterProps {
  source: DataSource;
}

export function Footer({ source }: FooterProps) {
  const isLive = source === 'live';

  return (
    <footer className="border-t border-slate-700/60 mt-8 py-5 text-center text-slate-600 text-xs">
      <p>
        {isLive ? (
          <>
            Live data from{' '}
            <a
              href="https://www.electricitymaps.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-400 underline underline-offset-2 text-green-600"
            >
              Electricity Maps
            </a>
            {' '}· Generation mix, carbon intensity &amp; regional data updated every 5 min
          </>
        ) : (
          <>
            Data simulated from CEA &amp; Grid-India public datasets ·{' '}
            <a
              href="https://grid-india.in"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-400 underline underline-offset-2"
            >
              grid-india.in
            </a>
            {' '}·{' '}
            <a
              href="https://cea.nic.in"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-400 underline underline-offset-2"
            >
              cea.nic.in
            </a>
          </>
        )}
      </p>
      <p className="mt-1">
        Grid frequency simulated · India Grid Monitor — inspired by{' '}
        <a
          href="https://www.kilowatts.io"
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-slate-400 underline underline-offset-2"
        >
          kilowatts.io
        </a>
      </p>
    </footer>
  );
}
