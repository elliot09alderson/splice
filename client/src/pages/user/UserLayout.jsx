import { NavLink, Outlet } from "react-router-dom";
import { LayoutDashboard, Banknote } from "lucide-react";
import AppHeader from "../../components/AppHeader";

const NAV_ITEMS = [
  { to: "/dashboard", label: "My account", icon: LayoutDashboard, end: true },
  { to: "/dashboard/requests", label: "Request funds", icon: Banknote, end: false },
];

function navClass({ isActive }) {
  return `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors duration-150 ${
    isActive ? "bg-accent/15 text-accent" : "text-muted-foreground hover:bg-muted hover:text-foreground"
  }`;
}

function mobileNavClass({ isActive }) {
  return `flex flex-1 flex-col items-center gap-1 py-2.5 text-xs font-medium transition-colors duration-150 ${
    isActive ? "text-accent" : "text-muted-foreground"
  }`;
}

export default function UserLayout() {
  return (
    <div className="min-h-svh bg-background pb-20 md:pb-0">
      <AppHeader subtitle="Your account" />

      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-start">
        <nav className="hidden flex-none flex-col gap-1 md:flex md:w-48">
          {NAV_ITEMS.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={navClass}>
              <item.icon size={18} aria-hidden="true" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-border bg-surface/95 backdrop-blur-sm md:hidden">
        {NAV_ITEMS.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.end} className={mobileNavClass}>
            <item.icon size={20} aria-hidden="true" />
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
