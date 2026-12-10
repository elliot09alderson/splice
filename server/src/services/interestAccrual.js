import Transaction from "../models/Transaction.js";
import { monthlyInterest, nextDueDate } from "../utils/interest.js";

// Posts one interest_charge transaction for every billing cycle that has
// elapsed since the user's last accrual, so monthly interest never needs to
// be entered by hand. Safe to call on every read — it's a no-op once caught up.
export async function accrueInterest(user, actorId) {
  let charged = false;
  let due = nextDueDate(user.billingDay, user.lastInterestAccrualAt);

  while (due <= new Date()) {
    const interest = monthlyInterest(user.principal, user.roiPercent);
    if (interest > 0) {
      user.principal = Math.round((user.principal + interest) * 100) / 100;
      await Transaction.create({
        user: user._id,
        type: "interest_charge",
        amount: interest,
        note: "Monthly interest (auto-calculated)",
        principalAfter: user.principal,
        createdBy: actorId || user._id,
        date: due,
      });
    }
    user.lastInterestAccrualAt = due;
    due = nextDueDate(user.billingDay, due);
    charged = true;
  }

  if (charged) await user.save();
  return charged;
}
