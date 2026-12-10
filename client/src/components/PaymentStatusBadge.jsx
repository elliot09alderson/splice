import { CheckCircle2, Clock, AlertCircle } from "lucide-react";

const STYLES = {
  paid: { label: "Paid", className: "bg-accent/15 text-accent", icon: CheckCircle2 },
  pending: { label: "Pending", className: "bg-muted text-muted-foreground", icon: Clock },
  late: { label: "Late", className: "bg-destructive/15 text-destructive", icon: AlertCircle },
};

export default function PaymentStatusBadge({ status }) {
  const style = STYLES[status] || STYLES.pending;
  const Icon = style.icon;
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${style.className}`}>
      <Icon size={13} strokeWidth={2.25} aria-hidden="true" />
      {style.label}
    </span>
  );
}
