export function FigureList({
  rows,
}: {
  rows: readonly { label: string; value: string; detail?: string }[];
}) {
  return (
    <dl className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline justify-between gap-6 px-5 py-3.5">
          <dt className="text-sm text-muted-foreground">
            {row.label}
            {row.detail ? <span className="mt-0.5 block text-xs">{row.detail}</span> : null}
          </dt>
          <dd className="text-sm font-medium tabular-nums">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}
