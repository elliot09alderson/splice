import { Router } from "express";
import Transaction from "../models/Transaction.js";
import LoanRequest from "../models/LoanRequest.js";
import { requireAuth } from "../middleware/auth.js";
import { monthlyInterest, nextDueDate } from "../utils/interest.js";
import { accrueInterest } from "../services/interestAccrual.js";

const router = Router();

async function getDisbursementDate(userId) {
  const first = await Transaction.findOne({ user: userId, type: "disbursement" }).sort({ date: 1 });
  return first?.date || null;
}

router.get("/dashboard", requireAuth, async (req, res) => {
  const user = req.user;
  await accrueInterest(user, user._id);

  const [recentTransactions, pendingRequest, disbursementDate] = await Promise.all([
    Transaction.find({ user: user._id }).sort({ date: -1, createdAt: -1 }).limit(5).populate("createdBy", "name role"),
    LoanRequest.findOne({ user: user._id, status: "pending" }).sort({ createdAt: -1 }),
    getDisbursementDate(user._id),
  ]);
  // Fetched newest-first to correctly capture the most recent 5, then reversed so
  // the ledger always reads oldest -> newest, top to bottom, with one consistent rule.
  const transactions = recentTransactions.reverse();

  res.json({
    principal: user.principal,
    roiPercent: user.roiPercent,
    interestDue: monthlyInterest(user.principal, user.roiPercent),
    dueDate: nextDueDate(user.billingDay),
    paymentStatus: user.paymentStatus,
    creditLimit: user.creditLimit,
    availableToRequest: Math.max(0, Math.round((user.creditLimit - user.principal) * 100) / 100),
    disbursementDate,
    pendingRequest: pendingRequest
      ? { id: pendingRequest._id, amount: pendingRequest.amount, note: pendingRequest.note, createdAt: pendingRequest.createdAt }
      : null,
    transactions: transactions.map((t) => ({
      id: t._id,
      type: t.type,
      amount: t.amount,
      note: t.note,
      principalAfter: t.principalAfter,
      date: t.date,
      createdBy: t.createdBy?.name || "Admin",
    })),
  });
});

router.post("/requests", requireAuth, async (req, res) => {
  const user = req.user;

  const existing = await LoanRequest.findOne({ user: user._id, status: "pending" });
  if (existing) return res.status(409).json({ error: "You already have a request pending approval" });

  const amount = Number(req.body?.amount);
  if (!amount || amount <= 0) return res.status(400).json({ error: "Enter a valid amount" });

  const available = Math.round((user.creditLimit - user.principal) * 100) / 100;
  if (amount > available) {
    return res.status(400).json({ error: `You can request up to ₹${available} (your limit is ₹${user.creditLimit})` });
  }

  const request = await LoanRequest.create({
    user: user._id,
    amount,
    note: (req.body?.note || "").trim(),
  });

  res.status(201).json({ request });
});

router.get("/requests", requireAuth, async (req, res) => {
  const requests = await LoanRequest.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50);
  res.json({ requests });
});

router.get("/transactions", requireAuth, async (req, res) => {
  const user = req.user;
  await accrueInterest(user, user._id);

  const recentTransactions = await Transaction.find({ user: user._id })
    .sort({ date: -1, createdAt: -1 })
    .limit(500)
    .populate("createdBy", "name role");
  const transactions = recentTransactions.reverse();

  res.json({
    user: { name: user.name, phone: user.phone, roiPercent: user.roiPercent, principal: user.principal },
    transactions: transactions.map((t) => ({
      id: t._id,
      type: t.type,
      amount: t.amount,
      note: t.note,
      principalAfter: t.principalAfter,
      date: t.date,
      createdBy: t.createdBy?.name || "Admin",
    })),
  });
});

export default router;
