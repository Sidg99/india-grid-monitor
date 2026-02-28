interface DataProvenanceBadgeProps {
  kind: 'live' | 'simulated' | 'modelled' | 'hybrid' | 'sandbox';
  label: string;
}

const STYLE_BY_KIND: Record<DataProvenanceBadgeProps['kind'], string> = {
  live: 'text-green-300 bg-green-500/15 border-green-500/30',
  simulated: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
  modelled: 'text-violet-300 bg-violet-500/15 border-violet-500/30',
  hybrid: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
  sandbox: 'text-red-300 bg-red-500/15 border-red-500/30',
};

export function DataProvenanceBadge({ kind, label }: DataProvenanceBadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${STYLE_BY_KIND[kind]}`}
    >
      {label}
    </span>
  );
}
