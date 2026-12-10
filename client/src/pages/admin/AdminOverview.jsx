import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, Wallet, Percent, Plus, ChevronRight, CircleOff } from "lucide-react";
import { api, apiErrorMessage } from "../../lib/api";
import { formatDate, formatMoney } from "../../lib/format";
import AppHeader from "../../components/AppHeader";
import StatCard from "../../components/StatCard";
import Button from "../../components/Button";
import PaymentStatusBadge from "../../components/PaymentStatusBadge";
import NewBorrowerModal from "./NewBorrowerModal";

export default function AdminOverview() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState(null);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);

  async function load() {
    try {
      const [{ data: ov }, { data: list }] = await Promise.all([
        api.get("/admin/overview"),
        api.get("/admin/users"),
      ]);
      setOverview(ov);
      setUsers(list.users);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not load admin data"));
    }
  }

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="min-h-svh bg-background">
      <AppHeader subtitle="Admin" />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {error ? (
          <p role="alert" className="mb-6 rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard icon={Users} label="Borrowers" value={overview ? overview.totalUsers : "—"} />
          <StatCard
            icon={Wallet}
            label="Total outstanding"
            value={overview ? formatMoney(overview.totalPrincipal) : "—"}
          />
          <StatCard
            icon={Percent}
            label="Interest due this cycle"
            tone="warning"
            value={overview ? formatMoney(overview.totalInterestDue) : "—"}
          />
        </div>

        <div className="mt-8 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-foreground">Borrowers</h2>
          <Button onClick={() => setShowModal(true)}>
            <Plus size={16} aria-hidden="true" />
            Add borrower
          </Button>
        </div>

        <div className="mt-3 overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
                <th scope="col" className="px-4 py-3 font-medium">
                  Name
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Phone
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Principal
                </th>
                <th scope="col" className="px-4 py-3 text-right font-medium">
                  Rate
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Next due
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Payment
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Account
                </th>
                <th scope="col" className="px-4 py-3" aria-hidden="true" />
              </tr>
            </thead>
            <tbody>
              {!users ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                    Loading…
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-muted-foreground">
                    <div className="flex flex-col items-center gap-2">
                      <CircleOff size={24} strokeWidth={1.5} aria-hidden="true" />
                      No borrowers yet. Add the first one.
                    </div>
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => navigate(`/admin/users/${u.id}`)}
                    className="cursor-pointer border-b border-border last:border-0 transition-colors duration-150 hover:bg-muted/30"
                  >
                    <td className="px-4 py-3 font-medium text-foreground">{u.name}</td>
                    <td className="px-4 py-3 font-mono text-muted-foreground">{u.phone}</td>
                    <td className="px-4 py-3 text-right font-mono text-foreground">{formatMoney(u.principal)}</td>
                    <td className="px-4 py-3 text-right font-mono text-muted-foreground">{u.roiPercent}%</td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDate(u.dueDate)}</td>
                    <td className="px-4 py-3">
                      <PaymentStatusBadge status={u.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${
                          u.isActive ? "bg-accent/15 text-accent" : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {u.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right text-muted-foreground">
                      <ChevronRight size={16} aria-hidden="true" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </main>

      {showModal ? (
        <NewBorrowerModal
          onClose={() => setShowModal(false)}
          onCreated={() => {
            setShowModal(false);
            load();
          }}
        />
      ) : null}
    </div>
  );
}
