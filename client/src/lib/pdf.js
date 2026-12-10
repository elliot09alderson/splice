import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatDate, formatMoney, TRANSACTION_LABELS } from "./format";

const INCREASES_DEBT = new Set(["disbursement", "interest_charge", "adjustment"]);

export function downloadStatementPdf({ user, transactions }) {
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text("Splice — Transaction Statement", 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(`Generated ${formatDate(new Date())}`, 14, 25);

  doc.setFontSize(11);
  doc.setTextColor(20);
  doc.text(`Borrower: ${user.name}`, 14, 35);
  doc.text(`Phone: ${user.phone}`, 14, 41);
  doc.text(`Interest rate: ${user.roiPercent}% / month`, 14, 47);
  doc.text(`Current outstanding: ${formatMoney(user.principal)}`, 14, 53);

  autoTable(doc, {
    startY: 62,
    head: [["Date", "Type", "Note / charge reason", "Amount", "Balance after"]],
    body: transactions.map((t) => [
      formatDate(t.date),
      TRANSACTION_LABELS[t.type] || t.type,
      t.note || "—",
      `${INCREASES_DEBT.has(t.type) ? "+" : "-"}${formatMoney(t.amount)}`,
      formatMoney(t.principalAfter),
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [15, 23, 42] },
    columnStyles: { 3: { halign: "right" }, 4: { halign: "right" } },
  });

  const fileSafeName = user.name.replace(/[^a-z0-9]+/gi, "_").toLowerCase();
  doc.save(`splice-statement-${fileSafeName}.pdf`);
}
