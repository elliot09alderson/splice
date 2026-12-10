export function formatMoney(amount) {
  const n = Number(amount) || 0;
  return n.toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  });
}

export function formatDate(date) {
  return new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTime(date) {
  return new Date(date).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function daysUntil(date) {
  const ms = new Date(date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0);
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

// Bank-statement-style reference: date-coded + a short unique suffix from the
// record's own id, e.g. TXN20261202-0FEC. No schema change needed — it's a
// display-only formatting of data we already have.
export function transactionRef(transaction) {
  const d = new Date(transaction.date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  const suffix = String(transaction.id).slice(-4).toUpperCase();
  return `TXN${y}${m}${day}-${suffix}`;
}

export const TRANSACTION_LABELS = {
  disbursement: "Disbursement",
  repayment: "Repayment",
  interest_charge: "Interest Charge",
  adjustment: "Late Fee / Other Charge",
};
