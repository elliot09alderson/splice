import { Inbox } from "lucide-react";
import TransactionBadge from "./TransactionBadge";
import { formatDate, formatMoney, transactionRef } from "../lib/format";

const INCREASES_DEBT = new Set(["disbursement", "interest_charge", "adjustment"]);

export default function TransactionTable({ transactions, showBalance = true, showAddedBy = false }) {
  if (!transactions?.length) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-12 text-center text-muted-foreground">
        <Inbox size={28} strokeWidth={1.5} aria-hidden="true" />
        <p className="text-sm">No transactions yet</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead>
          <tr className="border-b border-border bg-muted/40 text-xs uppercase tracking-wide text-muted-foreground">
            <th scope="col" className="px-4 py-3 font-medium">
              Txn ID
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Date
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Type
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Note
            </th>
            {showAddedBy ? (
              <th scope="col" className="px-4 py-3 font-medium">
                Added by
              </th>
            ) : null}
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Amount
            </th>
            {showBalance ? (
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Balance after
              </th>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {transactions.map((t) => {
            const increases = INCREASES_DEBT.has(t.type);
            return (
              <tr key={t.id} className="border-b border-border last:border-0 hover:bg-muted/30 transition-colors duration-150">
                <td className="px-4 py-3 whitespace-nowrap font-mono text-xs text-muted-foreground" title={t.id}>
                  {transactionRef(t)}
                </td>
                <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">{formatDate(t.date)}</td>
                <td className="px-4 py-3">
                  <TransactionBadge type={t.type} />
                </td>
                <td className="px-4 py-3 text-muted-foreground max-w-[220px] truncate" title={t.note || ""}>
                  {t.note || "—"}
                </td>
                {showAddedBy ? (
                  <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">{t.createdBy}</td>
                ) : null}
                <td
                  className={`px-4 py-3 text-right font-mono font-medium whitespace-nowrap ${
                    increases ? "text-destructive" : "text-accent"
                  }`}
                >
                  {increases ? "+" : "−"}
                  {formatMoney(t.amount)}
                </td>
                {showBalance ? (
                  <td className="px-4 py-3 text-right font-mono text-muted-foreground whitespace-nowrap">
                    {formatMoney(t.principalAfter)}
                  </td>
                ) : null}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
