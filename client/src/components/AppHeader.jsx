import { Link2, LogOut } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function AppHeader({ subtitle }) {
  const { user, logout } = useAuth();

  return (
    <header className="sticky top-0 z-10 border-b border-border bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-lg bg-accent/15 text-accent">
            <Link2 size={18} strokeWidth={2.25} aria-hidden="true" />
          </span>
          <div>
            <p className="text-sm font-semibold leading-tight text-foreground">Splice</p>
            <p className="text-xs leading-tight text-muted-foreground">{subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-sm text-muted-foreground sm:inline">{user?.name}</span>
          <button
            type="button"
            onClick={logout}
            className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground"
          >
            <LogOut size={16} aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
