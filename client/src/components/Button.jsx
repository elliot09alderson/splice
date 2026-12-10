import { Loader2 } from "lucide-react";

const VARIANTS = {
  primary: "bg-accent text-primary hover:bg-accent-dim",
  secondary: "bg-transparent text-foreground border border-border hover:bg-muted",
  danger: "bg-destructive/15 text-destructive hover:bg-destructive/25",
  ghost: "bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground",
};

export default function Button({
  variant = "primary",
  loading = false,
  disabled = false,
  className = "",
  children,
  type = "button",
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
