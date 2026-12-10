import { Router } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import LoanRequest from "../models/LoanRequest.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { monthlyInterest, nextDueDate, lateFeeAmount, LATE_FEE_PERCENT } from "../utils/interest.js";
import { accrueInterest } from "../services/interestAccrual.js";

const router = Router();
router.use(requireAuth, requireAdmin);

function summarize(user) {
  return {
    id: user._id,
    name: user.name,
    phone: user.phone,
    roiPercent: user.roiPercent,
    principal: user.principal,
    creditLimit: user.creditLimit,
    billingDay: user.billingDay,
    paymentStatus: user.paymentStatus,
    isActive: user.isActive,
    interestDue: monthlyInterest(user.principal, user.roiPercent),
    dueDate: nextDueDate(user.billingDay),
  };
}

async function getDisbursementDate(userId) {
  const first = await Transaction.findOne({ user: userId, type: "disbursement" }).sort({ date: 1 });
  return first?.date || null;
}

router.get("/overview", async (req, res) => {
  const users = await User.find({ role: "user" });
  for (const u of users) {
    await accrueInterest(u, req.user._id);
  }
  const totalPrincipal = users.reduce((sum, u) => sum + u.principal, 0);
  const totalInterestDue = users.reduce((sum, u) => sum + monthlyInterest(u.principal, u.roiPercent), 0);
  res.json({
    totalUsers: users.length,
    totalPrincipal,
    totalInterestDue: Math.round(totalInterestDue * 100) / 100,
  });
});

router.get("/users", async (req, res) => {
  const users = await User.find({ role: "user" }).sort({ createdAt: -1 });
  for (const u of users) {
    await accrueInterest(u, req.user._id);
  }
  res.json({ users: users.map(summarize) });
});

router.post("/users", async (req, res) => {
  const { name, phone, password, principal = 0, roiPercent = 4, billingDay = 1, creditLimit = 200000 } = req.body || {};

  if (!name || !phone || !password) {
    return res.status(400).json({ error: "Name, phone and password are required" });
  }
  if (!/^\d{6}$/.test(password)) {
    return res.status(400).json({ error: "Password must be exactly 6 digits" });
  }

  const existing = await User.findOne({ phone: String(phone).trim() });
  if (existing) return res.status(409).json({ error: "A user with this phone number already exists" });

  const passwordHash = await bcrypt.hash(String(password), 10);
  const user = await User.create({
    name,
    phone: String(phone).trim(),
    passwordHash,
    role: "user",
    principal: Number(principal) || 0,
    roiPercent: Number(roiPercent) >= 0 ? Number(roiPercent) : 4,
    billingDay: Number(billingDay) || 1,
    creditLimit: Number(creditLimit) >= 0 ? Number(creditLimit) : 200000,
  });

  if (user.principal > 0) {
    await Transaction.create({
      user: user._id,
      type: "disbursement",
      amount: user.principal,
      note: "Opening balance",
      principalAfter: user.principal,
      createdBy: req.user._id,
    });
  }

  res.status(201).json({ user: summarize(user) });
});

router.get("/users/:id", async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: "user" });
  if (!user) return res.status(404).json({ error: "User not found" });

  await accrueInterest(user, req.user._id);

  const [recentTransactions, disbursementDate] = await Promise.all([
    Transaction.find({ user: user._id }).sort({ date: -1, createdAt: -1 }).limit(50).populate("createdBy", "name"),
    getDisbursementDate(user._id),
  ]);
  // Fetched newest-first to correctly capture the most recent 50, then reversed so
  // the ledger always reads oldest -> newest, top to bottom, with one consistent rule.
  const transactions = recentTransactions.reverse();

  res.json({
    user: { ...summarize(user), disbursementDate },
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

router.patch("/users/:id", async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: "user" });
  if (!user) return res.status(404).json({ error: "User not found" });

  await accrueInterest(user, req.user._id);

  const { roiPercent, billingDay, name, phone, isActive, password, creditLimit } = req.body || {};

  if (roiPercent !== undefined) {
    if (Number(roiPercent) < 0) return res.status(400).json({ error: "ROI cannot be negative" });
    user.roiPercent = Number(roiPercent);
  }
  if (billingDay !== undefined) {
    const day = Number(billingDay);
    if (day < 1 || day > 28) return res.status(400).json({ error: "Billing day must be between 1 and 28" });
    user.billingDay = day;
  }
  if (creditLimit !== undefined) {
    if (Number(creditLimit) < 0) return res.status(400).json({ error: "Credit limit cannot be negative" });
    user.creditLimit = Number(creditLimit);
  }
  if (name !== undefined && name.trim()) user.name = name.trim();
  if (phone !== undefined) {
    const cleanPhone = String(phone).trim();
    if (!/^\d{10}$/.test(cleanPhone)) return res.status(400).json({ error: "Phone must be exactly 10 digits" });
    const existing = await User.findOne({ phone: cleanPhone, _id: { $ne: user._id } });
    if (existing) return res.status(409).json({ error: "Another user already has this phone number" });
    user.phone = cleanPhone;
  }
  if (isActive !== undefined) user.isActive = Boolean(isActive);
  if (password !== undefined) {
    if (!/^\d{6}$/.test(password)) return res.status(400).json({ error: "Password must be exactly 6 digits" });
    user.passwordHash = await bcrypt.hash(String(password), 10);
  }

  await user.save();
  res.json({ user: summarize(user) });
});

router.post("/users/:id/transactions", async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: "user" });
  if (!user) return res.status(404).json({ error: "User not found" });

  await accrueInterest(user, req.user._id);

  const { type, amount, note = "", date } = req.body || {};
  const validTypes = ["disbursement", "repayment", "interest_charge", "adjustment"];
  if (!validTypes.includes(type)) return res.status(400).json({ error: "Invalid transaction type" });

  const amt = Number(amount);
  if (!amt || Number.isNaN(amt)) return res.status(400).json({ error: "Amount is required" });
  if (type !== "adjustment" && amt <= 0) {
    return res.status(400).json({ error: "Amount must be positive for this transaction type" });
  }

  let delta = 0;
  if (type === "disbursement" || type === "interest_charge") delta = amt;
  else if (type === "repayment") delta = -amt;
  else if (type === "adjustment") delta = amt;

  user.principal = Math.max(0, Math.round((user.principal + delta) * 100) / 100);

  const txDate = date ? new Date(date) : new Date();

  // A disbursement establishes when interest should start counting from — anchor
  // accrual to the earliest known disbursement so monthly interest isn't missed
  // (or double-charged) when a backdated loan is entered after the fact.
  if (type === "disbursement" && txDate < user.lastInterestAccrualAt) {
    user.lastInterestAccrualAt = txDate;
  }

  await user.save();

  const transaction = await Transaction.create({
    user: user._id,
    type,
    amount: amt,
    note,
    principalAfter: user.principal,
    createdBy: req.user._id,
    date: txDate,
  });

  res.status(201).json({ transaction, user: summarize(user) });
});

router.patch("/users/:id/payment-status", async (req, res) => {
  const user = await User.findOne({ _id: req.params.id, role: "user" });
  if (!user) return res.status(404).json({ error: "User not found" });

  await accrueInterest(user, req.user._id);

  const { status } = req.body || {};
  if (!["pending", "paid", "late"].includes(status)) {
    return res.status(400).json({ error: "Invalid payment status" });
  }

  let transaction = null;

  // Only fire the automatic late fee the moment a cycle transitions into "late".
  if (status === "late" && user.paymentStatus !== "late") {
    const fee = lateFeeAmount(user.principal);
    if (fee > 0) {
      user.principal = Math.round((user.principal + fee) * 100) / 100;
      transaction = await Transaction.create({
        user: user._id,
        type: "adjustment",
        amount: fee,
        note: `Late fee (${LATE_FEE_PERCENT}%) — payment marked late`,
        principalAfter: user.principal,
        createdBy: req.user._id,
      });
    }
  }

  user.paymentStatus = status;
  await user.save();

  res.json({ user: summarize(user), transaction });
});

router.get("/requests", async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const requests = await LoanRequest.find(filter)
    .sort({ createdAt: -1 })
    .limit(100)
    .populate("user", "name phone principal creditLimit");

  res.json({
    requests: requests.map((r) => ({
      id: r._id,
      amount: r.amount,
      note: r.note,
      status: r.status,
      createdAt: r.createdAt,
      user: r.user && {
        id: r.user._id,
        name: r.user.name,
        phone: r.user.phone,
        principal: r.user.principal,
        creditLimit: r.user.creditLimit,
      },
    })),
  });
});

router.patch("/requests/:id", async (req, res) => {
  const request = await LoanRequest.findById(req.params.id);
  if (!request) return res.status(404).json({ error: "Request not found" });
  if (request.status !== "pending") return res.status(409).json({ error: "This request has already been decided" });

  const { action } = req.body || {};
  if (!["approve", "reject"].includes(action)) return res.status(400).json({ error: "Invalid action" });

  const user = await User.findById(request.user);
  if (!user) return res.status(404).json({ error: "Borrower not found" });

  await accrueInterest(user, req.user._id);

  let transaction = null;

  if (action === "approve") {
    user.principal = Math.round((user.principal + request.amount) * 100) / 100;
    await user.save();

    transaction = await Transaction.create({
      user: user._id,
      type: "disbursement",
      amount: request.amount,
      note: request.note ? `Top-up approved: ${request.note}` : "Top-up approved",
      principalAfter: user.principal,
      createdBy: req.user._id,
    });
  }

  request.status = action === "approve" ? "approved" : "rejected";
  request.decidedBy = req.user._id;
  request.decidedAt = new Date();
  await request.save();

  res.json({ request, user: summarize(user), transaction });
});

export default router;
