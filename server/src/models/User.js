import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ["admin", "user"], default: "user" },

    // monthly rate of interest, in percent (e.g. 4 => 4% per month)
    roiPercent: { type: Number, default: 4, min: 0 },

    // current amount this person owes
    principal: { type: Number, default: 0, min: 0 },

    // maximum total principal this borrower may be disbursed, across all top-ups
    creditLimit: { type: Number, default: 200000, min: 0 },

    // day of month (1-28) interest/EMI is due on
    billingDay: { type: Number, default: 1, min: 1, max: 28 },

    // admin-tracked status of the current billing cycle's EMI/interest payment
    paymentStatus: { type: String, enum: ["pending", "paid", "late"], default: "pending" },

    // internal cursor: interest has been posted as a transaction up through this date.
    // Automatically catches up (posts one interest_charge per elapsed cycle) whenever
    // the account is next read, so monthly interest never needs manual entry.
    lastInterestAccrualAt: { type: Date, default: Date.now },

    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model("User", userSchema);
