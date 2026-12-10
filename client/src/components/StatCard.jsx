export default function StatCard({ icon: Icon, label, value, hint, tone = "default" }) {
  const toneClasses = {
    default: "text-foreground",
    accent: "text-accent",
    warning: "text-warning",
    destructive: "text-destructive",
  };

  return (
    <div className="rounded-xl border border-border bg-surface p-5 flex flex-col gap-3 shadow-[0_1px_3px_rgba(0,0,0,0.2)] transition-shadow duration-200 hover:shadow-[0_4px_16px_rgba(0,0,0,0.3)]">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        {Icon ? (
          <span className="grid size-9 place-items-center rounded-lg bg-muted text-muted-foreground">
            <Icon size={18} strokeWidth={2} aria-hidden="true" />
          </span>
        ) : null}
      </div>
      <div className={`text-2xl font-semibold font-mono tracking-tight ${toneClasses[tone]}`}>
        {value}
      </div>
      {hint ? <div className="text-xs text-muted-foreground">{hint}</div> : null}
    </div>
  );
}
