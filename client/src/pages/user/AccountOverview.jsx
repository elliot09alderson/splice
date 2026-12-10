import { useEffect, useState } from "react";
import { Wallet, Percent, CalendarClock, History, FileDown } from "lucide-react";
import { api, apiErrorMessage } from "../../lib/api";
import { formatDate, formatMoney, daysUntil } from "../../lib/format";
import StatCard from "../../components/StatCard";
import TransactionTable from "../../components/TransactionTable";
import PaymentStatusBadge from "../../components/PaymentStatusBadge";
import BalanceChart from "../../components/BalanceChart";
import Button from "../../components/Button";

export default function AccountOverview() {
  const [data, setData] = useState(null);
  const [transactions, setTransactions] = useState(null);
  const [chartPoints, setChartPoints] = useState(null);
  const [error, setError] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  useEffect(() => {
    let active = true;

    api
      .get("/me/dashboard")
      .then(({ data }) => {
        if (active) setData(data);
      })
      .catch((err) => {
        if (active) setError(apiErrorMessage(err, "Could not load your dashboard"));
      });

    api
      .get("/me/transactions")
      .then(({ data: statement }) => {
        if (!active) return;
        // API now returns the ledger oldest -> newest directly.
        setTransactions(statement.transactions);
        setChartPoints(statement.transactions.map((t) => ({ date: t.date, value: t.principalAfter })));
      })
      .catch(() => {
        if (active) setChartPoints([]);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleDownload() {
    setDownloadError("");
    setDownloading(true);
    try {
      const [{ data: statement }, { downloadStatementPdf }] = await Promise.all([
        api.get("/me/transactions"),
        import("../../lib/pdf"),
      ]);
      downloadStatementPdf(statement);
    } catch (err) {
      setDownloadError(apiErrorMessage(err, "Could not generate statement"));
    } finally {
      setDownloading(false);
    }
  }

  if (error) {
    return (
      <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
        {error}
      </p>
    );
  }

  if (!data) {
    return <p className="text-sm text-muted-foreground">Loading your account…</p>;
  }

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={Wallet}
          label="Outstanding principal"
          value={formatMoney(data.principal)}
          hint={data.disbursementDate ? `Disbursed ${formatDate(data.disbursementDate)}` : undefined}
        />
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
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface px-4 py-3">
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          This cycle's payment status
          <PaymentStatusBadge status={data.paymentStatus} />
        </div>
        {data.paymentStatus === "late" ? (
          <span className="text-xs text-destructive">A 10% late fee was added — see it below in your transactions.</span>
        ) : null}
      </div>

      {chartPoints ? (
        <div className="mt-6">
          <BalanceChart points={chartPoints} />
        </div>
      ) : null}

      <div className="mt-8">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History size={16} className="text-muted-foreground" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-foreground">Transaction history</h2>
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
        {transactions ? (
          <TransactionTable transactions={transactions} showAddedBy />
        ) : (
          <p className="text-sm text-muted-foreground">Loading transactions…</p>
        )}
      </div>
    </>
  );
}
