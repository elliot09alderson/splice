import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { formatDate, transactionRef, TRANSACTION_LABELS } from "./format";

const INCREASES_DEBT = new Set(["disbursement", "interest_charge", "adjustment"]);

// jsPDF's built-in fonts (Helvetica/WinAnsi) can't render the ₹ glyph — it comes
// out as a garbled character and throws off that line's kerning. Use a plain
// "Rs." prefix in the PDF only; the web UI keeps ₹ since browsers render it fine.
function formatMoneyPdf(amount) {
  const n = Number(amount) || 0;
  return `Rs. ${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function downloadStatementPdf({ user, transactions }) {
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text("Splice - Transaction Statement", 14, 18);

  doc.setFontSize(10);
  doc.setTextColor(90);
  doc.text(`Generated ${formatDate(new Date())}`, 14, 25);

  doc.setFontSize(11);
  doc.setTextColor(20);
  doc.text(`Borrower: ${user.name}`, 14, 35);
  doc.text(`Phone: ${user.phone}`, 14, 41);
  doc.text(`Interest rate: ${user.roiPercent}% / month`, 14, 47);
  doc.text(`Current outstanding: ${formatMoneyPdf(user.principal)}`, 14, 53);

  autoTable(doc, {
    startY: 62,
    head: [["Txn ID", "Date", "Type", "Note / charge reason", "Amount", "Balance after"]],
    body: transactions.map((t) => [
      transactionRef(t),
      formatDate(t.date),
      TRANSACTION_LABELS[t.type] || t.type,
      t.note || "-",
      `${INCREASES_DEBT.has(t.type) ? "+" : "-"}${formatMoneyPdf(t.amount)}`,
      formatMoneyPdf(t.principalAfter),
    ]),
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [15, 23, 42] },
    columnStyles: {
      0: { cellWidth: 32 },
      1: { cellWidth: 22 },
      2: { cellWidth: 24 },
      3: { cellWidth: "auto" },
      4: { cellWidth: 30, halign: "right" },
      5: { cellWidth: 29, halign: "right" },
    },
  });

  const fileSafeName = user.name.replace(/[^a-z0-9]+/gi, "_").toLowerCase();
  doc.save(`splice-statement-${fileSafeName}.pdf`);
}
