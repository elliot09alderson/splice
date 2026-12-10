import { ArrowDownLeft, ArrowUpRight, AlertTriangle, Percent } from "lucide-react";
import { TRANSACTION_LABELS } from "../lib/format";

const STYLES = {
  disbursement: { className: "bg-muted text-foreground", icon: ArrowUpRight },
  repayment: { className: "bg-accent/15 text-accent", icon: ArrowDownLeft },
  interest_charge: { className: "bg-warning/15 text-warning", icon: Percent },
  adjustment: { className: "bg-destructive/15 text-destructive", icon: AlertTriangle },
};

export default function TransactionBadge({ type }) {
  const style = STYLES[type] || STYLES.adjustment;
  const Icon = style.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${style.className}`}
    >
      <Icon size={13} strokeWidth={2.25} aria-hidden="true" />
      {TRANSACTION_LABELS[type] || type}
    </span>
  );
}
