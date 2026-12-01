export function MetricsBar({
  items,
}: {
  items: Array<{ label: string; value: string | number }>;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <div key={item.label} className="metric">
          <div className="text-xs font-semibold uppercase tracking-wide text-ink-400">
            {item.label}
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-ink-900">
            {item.value}
          </div>
        </div>
      ))}
    </div>
  );
}
