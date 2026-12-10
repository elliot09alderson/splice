import { Router } from "express";
import Transaction from "../models/Transaction.js";
import { requireAuth } from "../middleware/auth.js";
import { monthlyInterest, nextDueDate } from "../utils/interest.js";
import { accrueInterest } from "../services/interestAccrual.js";

const router = Router();

router.get("/dashboard", requireAuth, async (req, res) => {
  const user = req.user;
  await accrueInterest(user, user._id);

  const transactions = await Transaction.find({ user: user._id })
    .sort({ date: -1 })
    .limit(5)
    .populate("createdBy", "name role");

  res.json({
    principal: user.principal,
    roiPercent: user.roiPercent,
    interestDue: monthlyInterest(user.principal, user.roiPercent),
    dueDate: nextDueDate(user.billingDay),
    paymentStatus: user.paymentStatus,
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

router.get("/transactions", requireAuth, async (req, res) => {
  const user = req.user;
  await accrueInterest(user, user._id);

  const transactions = await Transaction.find({ user: user._id })
    .sort({ date: -1 })
    .limit(500)
    .populate("createdBy", "name role");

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
