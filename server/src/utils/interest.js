// Simple (non-compounding) monthly interest on the outstanding principal.
export function monthlyInterest(principal, roiPercent) {
  return Math.round(principal * (roiPercent / 100) * 100) / 100;
}

// Flat penalty rate charged on top of principal when a cycle is marked late.
export const LATE_FEE_PERCENT = 10;

export function lateFeeAmount(principal) {
  return Math.round(principal * (LATE_FEE_PERCENT / 100) * 100) / 100;
}

// Next due date for a given billing day, always in the future (or today).
export function nextDueDate(billingDay, from = new Date()) {
  const year = from.getFullYear();
  const month = from.getMonth();
  const day = from.getDate();

  let due = new Date(year, month, billingDay);
  if (day >= billingDay) {
    due = new Date(year, month + 1, billingDay);
  }
  return due;
}
