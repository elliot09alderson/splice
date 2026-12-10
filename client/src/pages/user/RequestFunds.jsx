import { useEffect, useState } from "react";
import { Banknote, Clock3, History, CheckCircle2, XCircle, Wallet } from "lucide-react";
import { api, apiErrorMessage } from "../../lib/api";
import { formatDateTime, formatMoney } from "../../lib/format";
import StatCard from "../../components/StatCard";
import Button from "../../components/Button";
import RequestMoneyModal from "./RequestMoneyModal";

const STATUS_STYLE = {
  pending: { label: "Pending", className: "bg-muted text-muted-foreground", icon: Clock3 },
  approved: { label: "Approved", className: "bg-accent/15 text-accent", icon: CheckCircle2 },
  rejected: { label: "Rejected", className: "bg-destructive/15 text-destructive", icon: XCircle },
};

export default function RequestFunds() {
  const [data, setData] = useState(null);
  const [history, setHistory] = useState(null);
  const [error, setError] = useState("");
  const [showModal, setShowModal] = useState(false);

  function load() {
    return Promise.all([
      api.get("/me/dashboard").then(({ data }) => setData(data)),
      api.get("/me/requests").then(({ data }) => setHistory(data.requests)),
    ]).catch((err) => setError(apiErrorMessage(err, "Could not load your requests")));
  }

  useEffect(() => {
    load();
  }, []);

  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {error}
      </p>
    );
  }

  if (!data) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          icon={Banknote}
          label="Available to request"
          value={formatMoney(data.availableToRequest)}
          tone="accent"
          hint={`Limit ${formatMoney(data.creditLimit)}`}
        />
        <StatCard icon={Wallet} label="Current outstanding" value={formatMoney(data.principal)} />
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
        {data.pendingRequest ? (
          <div className="flex items-center gap-2 text-sm">
            <Clock3 size={16} className="text-warning" aria-hidden="true" />
            <span className="text-foreground">
              Request for {formatMoney(data.pendingRequest.amount)} is awaiting admin approval.
            </span>
          </div>
        ) : (
          <span className="text-sm text-muted-foreground">Need more money? Send a request to your admin.</span>
        )}
        <Button
          onClick={() => setShowModal(true)}
          disabled={Boolean(data.pendingRequest) || data.availableToRequest <= 0}
          className="w-full sm:w-auto"
        >
          Request more money
        </Button>
      </div>

      <div className="mt-8">
        <div className="mb-3 flex items-center gap-2">
          <History size={16} className="text-muted-foreground" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-foreground">Request history</h2>
        </div>

        {!history ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : history.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">
            You haven't requested any funds yet.
          </p>
        ) : (
          <div className="flex flex-col gap-2">
            {history.map((r) => {
              const style = STATUS_STYLE[r.status] || STATUS_STYLE.pending;
              const Icon = style.icon;
              const amountLabel = r.status === "approved" ? "Disbursed" : "Requested";
              return (
                <div
                  key={r.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3"
                >
                  <div>
                    <p className="font-mono text-sm font-medium text-foreground">
                      <span className="font-sans font-normal text-muted-foreground">{amountLabel}: </span>
                      {formatMoney(r.amount)}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {r.note ? `${r.note} · ` : ""}
                      Requested {formatDateTime(r.createdAt)}
                      {r.decidedAt ? ` · Decided ${formatDateTime(r.decidedAt)}` : ""}
                    </p>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${style.className}`}>
                    <Icon size={13} strokeWidth={2.25} aria-hidden="true" />
                    {style.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showModal ? (
        <RequestMoneyModal
          available={data.availableToRequest}
          onClose={() => setShowModal(false)}
          onSubmitted={() => {
            setShowModal(false);
            load();
          }}
        />
      ) : null}
    </>
  );
}
