import { formatMoney } from "../lib/format";

const BAR_HEIGHT = 20;
const GAP = 10;
const MAX_ROWS = 8;

export default function BorrowerBarChart({ borrowers }) {
  const rows = [...(borrowers || [])]
    .filter((b) => b.principal > 0)
    .sort((a, b) => b.principal - a.principal)
    .slice(0, MAX_ROWS);

  if (rows.length === 0) {
    return (
      <div className="flex h-24 items-center justify-center rounded-xl border border-dashed border-border text-sm text-muted-foreground">
        No outstanding balances yet.
      </div>
    );
  }

  const max = Math.max(...rows.map((r) => r.principal));
  const remaining = (borrowers || []).filter((b) => b.principal > 0).length - rows.length;

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <p className="mb-4 text-xs font-medium text-muted-foreground">Outstanding principal by borrower</p>
      <div className="flex flex-col" style={{ gap: `${GAP}px` }}>
        {rows.map((r) => {
          const pct = Math.max(2, (r.principal / max) * 100);
          return (
            <div key={r.id} className="flex items-center gap-3">
              <span className="w-24 flex-none truncate text-sm text-foreground" title={r.name}>
                {r.name}
              </span>
              <div className="relative flex-1 rounded-full bg-muted" style={{ height: `${BAR_HEIGHT}px` }}>
                <div
                  className="absolute inset-y-0 left-0 rounded-full bg-accent transition-[width] duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="w-24 flex-none text-right font-mono text-sm text-foreground">
                {formatMoney(r.principal)}
              </span>
            </div>
          );
        })}
      </div>
      {remaining > 0 ? (
        <p className="mt-3 text-xs text-muted-foreground">+{remaining} more in the table below</p>
      ) : null}
    </div>
  );
}
