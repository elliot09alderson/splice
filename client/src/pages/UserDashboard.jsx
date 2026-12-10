import { useEffect, useState } from "react";
import { Wallet, Percent, CalendarClock, History, FileDown, Banknote, Clock3 } from "lucide-react";
import { api, apiErrorMessage } from "../lib/api";
import { formatDate, formatMoney, daysUntil } from "../lib/format";
import AppHeader from "../components/AppHeader";
import StatCard from "../components/StatCard";
import TransactionTable from "../components/TransactionTable";
import PaymentStatusBadge from "../components/PaymentStatusBadge";
import Button from "../components/Button";
import RequestMoneyModal from "./RequestMoneyModal";

export default function UserDashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [showRequestModal, setShowRequestModal] = useState(false);

  function load() {
    return api
      .get("/me/dashboard")
      .then(({ data }) => setData(data))
      .catch((err) => setError(apiErrorMessage(err, "Could not load your dashboard")));
  }

  useEffect(() => {
    load();
  }, []);

  async function handleDownload() {
    setDownloadError("");
    setDownloading(true);
    try {
      const [{ data: statement }, { downloadStatementPdf }] = await Promise.all([
        api.get("/me/transactions"),
        import("../lib/pdf"),
      ]);
      downloadStatementPdf(statement);
    } catch (err) {
      setDownloadError(apiErrorMessage(err, "Could not generate statement"));
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="min-h-svh bg-background">
      <AppHeader subtitle="Your account" />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {error ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        ) : !data ? (
          <p className="text-sm text-muted-foreground">Loading your dashboard…</p>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard icon={Wallet} label="Outstanding principal" value={formatMoney(data.principal)} />
              <StatCard
                icon={Percent}
                label="Interest rate"
                value={`${data.roiPercent}% / month`}
                hint={`≈ ${formatMoney(data.interestDue)} this cycle`}
              />
              <StatCard
                icon={CalendarClock}
                label="Upcoming EMI / interest due"
                value={formatMoney(data.interestDue)}
                tone="warning"
                hint={`Due ${formatDate(data.dueDate)} (${daysUntil(data.dueDate)} days)`}
              />
              <StatCard
                icon={Banknote}
                label="Available to request"
                value={formatMoney(data.availableToRequest)}
                hint={`Limit ${formatMoney(data.creditLimit)}`}
              />
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                This cycle's payment status
                <PaymentStatusBadge status={data.paymentStatus} />
              </div>
              {data.paymentStatus === "late" ? (
                <span className="text-xs text-destructive">
                  A 10% late fee was added — see it below in your transactions.
                </span>
              ) : null}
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
                <span className="text-sm text-muted-foreground">Need more money? Ask your admin to disburse more.</span>
              )}
              <Button
                variant="secondary"
                onClick={() => setShowRequestModal(true)}
                disabled={Boolean(data.pendingRequest) || data.availableToRequest <= 0}
              >
                Request more money
              </Button>
            </div>

            <div className="mt-8">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <History size={16} className="text-muted-foreground" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-foreground">Recent transactions</h2>
                </div>
                <Button variant="secondary" onClick={handleDownload} loading={downloading} className="w-full sm:w-auto">
                  <FileDown size={16} aria-hidden="true" />
                  Download statement (PDF)
                </Button>
              </div>
              {downloadError ? (
                <p role="alert" className="mb-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {downloadError}
                </p>
              ) : null}
              <TransactionTable transactions={data.transactions} showAddedBy />
            </div>
          </>
        )}

        {showRequestModal && data ? (
          <RequestMoneyModal
            available={data.availableToRequest}
            onClose={() => setShowRequestModal(false)}
            onSubmitted={() => {
              setShowRequestModal(false);
              load();
            }}
          />
        ) : null}
      </main>
    </div>
  );
}
