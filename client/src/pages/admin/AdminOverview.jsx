import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Users, Wallet, Percent, Plus, ChevronRight, CircleOff, Inbox, Check, X } from "lucide-react";
import { api, apiErrorMessage } from "../../lib/api";
import { formatDate, formatDateTime, formatMoney } from "../../lib/format";
import AppHeader from "../../components/AppHeader";
import StatCard from "../../components/StatCard";
import Button from "../../components/Button";
import PaymentStatusBadge from "../../components/PaymentStatusBadge";
import BorrowerBarChart from "../../components/BorrowerBarChart";
import NewBorrowerModal from "./NewBorrowerModal";

export default function AdminOverview() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState(null);
  const [users, setUsers] = useState(null);
  const [requests, setRequests] = useState(null);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [decidingId, setDecidingId] = useState(null);
  const [requestError, setRequestError] = useState("");

  async function load() {
    try {
      const [{ data: ov }, { data: list }, { data: reqs }] = await Promise.all([
        api.get("/admin/overview"),
        api.get("/admin/users"),
        api.get("/admin/requests", { params: { status: "pending" } }),
      ]);
      setOverview(ov);
      setUsers(list.users);
      setRequests(reqs.requests);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not load admin data"));
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function decide(id, action) {
    setRequestError("");
    setDecidingId(id);
    try {
      await api.patch(`/admin/requests/${id}`, { action });
      load();
    } catch (err) {
      setRequestError(apiErrorMessage(err, "Could not update this request"));
    } finally {
      setDecidingId(null);
    }
  }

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

        {users ? (
          <div className="mt-6">
            <BorrowerBarChart borrowers={users} />
          </div>
        ) : null}

        <div className="mt-8">
          <div className="mb-3 flex items-center gap-2">
            <Inbox size={16} className="text-muted-foreground" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">Pending requests</h2>
            {requests && requests.length > 0 ? (
              <span className="rounded-full bg-warning/15 px-2 py-0.5 text-xs font-medium text-warning">
                {requests.length}
              </span>
            ) : null}
          </div>

          {requestError ? (
            <p role="alert" className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {requestError}
            </p>
          ) : null}

          {!requests ? null : requests.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
              No pending requests.
            </p>
          ) : (
            <div className="flex flex-col gap-3">
              {requests.map((r) => (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {r.user?.name || "Unknown"}{" "}
                      <span className="font-mono text-accent">{formatMoney(r.amount)}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {r.note ? `${r.note} · ` : ""}
                      requested {formatDateTime(r.createdAt)}
                      {r.user ? ` · current ${formatMoney(r.user.principal)} / limit ${formatMoney(r.user.creditLimit)}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      disabled={decidingId === r.id}
                      onClick={() => decide(r.id, "reject")}
                    >
                      <X size={16} aria-hidden="true" />
                      Reject
                    </Button>
                    <Button disabled={decidingId === r.id} onClick={() => decide(r.id, "approve")}>
                      <Check size={16} aria-hidden="true" />
                      Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-foreground">Borrowers</h2>
          <Button onClick={() => setShowModal(true)} className="w-full sm:w-auto">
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
