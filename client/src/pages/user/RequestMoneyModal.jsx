import { useState } from "react";
import { api, apiErrorMessage } from "../../lib/api";
import { formatMoney } from "../../lib/format";
import Field, { inputClass } from "../../components/Field";
import Button from "../../components/Button";
import Modal from "../../components/Modal";

export default function RequestMoneyModal({ available, onClose, onSubmitted }) {
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    const amt = Number(amount);
    if (!amt || amt <= 0) return setError("Enter a valid amount");
    if (amt > available) return setError(`You can request up to ${formatMoney(available)}`);

    setSubmitting(true);
    try {
      await api.post("/me/requests", { amount: amt, note: note.trim() });
      onSubmitted();
    } catch (err) {
      setError(apiErrorMessage(err, "Could not submit your request"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Request more money" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <p className="text-sm text-muted-foreground">
          You can request up to <span className="font-mono text-foreground">{formatMoney(available)}</span> more.
          Your admin will review and disburse it.
        </p>

        <Field label="Amount (₹)" id="req-amount">
          <input
            id="req-amount"
            className={`${inputClass} font-mono`}
            type="number"
            min="0"
            max={available}
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            autoFocus
            required
          />
        </Field>

        <Field label="Reason (optional)" id="req-note">
          <input
            id="req-note"
            className={inputClass}
            placeholder="e.g. medical expense, rent"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>

        {error ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <div className="mt-1 flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting} disabled={available <= 0}>
            Send request
          </Button>
        </div>
      </form>
    </Modal>
  );
}
