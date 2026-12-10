import { Loader2 } from "lucide-react";

const VARIANTS = {
  primary: "bg-accent text-primary hover:bg-accent-dim shadow-[0_1px_3px_rgba(0,0,0,0.3)] hover:shadow-[0_4px_12px_rgba(34,197,94,0.25)]",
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
      className={`inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-all duration-150 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 ${VARIANTS[variant]} ${className}`}
      {...props}
    >
      {loading ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
}
