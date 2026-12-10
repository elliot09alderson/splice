import { useState } from "react";
import { api, apiErrorMessage } from "../../lib/api";
import Field, { inputClass } from "../../components/Field";
import Button from "../../components/Button";
import Modal from "../../components/Modal";

const initial = { name: "", phone: "", password: "", principal: "", roiPercent: "4", billingDay: "1", creditLimit: "200000" };

export default function NewBorrowerModal({ onClose, onCreated }) {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function update(key, value) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!form.name.trim()) return setError("Name is required");
    if (!/^\d{10}$/.test(form.phone)) return setError("Enter a valid 10-digit phone number");
    if (!/^\d{6}$/.test(form.password)) return setError("PIN must be exactly 6 digits");

    const day = Number(form.billingDay);
    if (day < 1 || day > 28) return setError("Billing day must be between 1 and 28");

    setSubmitting(true);
    try {
      const { data } = await api.post("/admin/users", {
        name: form.name.trim(),
        phone: form.phone,
        password: form.password,
        principal: form.principal ? Number(form.principal) : 0,
        roiPercent: Number(form.roiPercent),
        billingDay: day,
        creditLimit: form.creditLimit ? Number(form.creditLimit) : 200000,
      });
      onCreated(data.user);
    } catch (err) {
      setError(apiErrorMessage(err, "Could not create borrower"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal title="Add borrower" onClose={onClose}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        <Field label="Full name" id="nb-name">
          <input
            id="nb-name"
            className={inputClass}
            value={form.name}
            onChange={(e) => update("name", e.target.value)}
            autoComplete="name"
            required
          />
        </Field>

        <Field label="Phone number" id="nb-phone" hint="Used to log in">
          <input
            id="nb-phone"
            className={`${inputClass} font-mono`}
            inputMode="numeric"
            maxLength={10}
            value={form.phone}
            onChange={(e) => update("phone", e.target.value.replace(/\D/g, "").slice(0, 10))}
            required
          />
        </Field>

        <Field label="6-digit PIN" id="nb-password" hint="They'll use this to log in">
          <input
            id="nb-password"
            className={`${inputClass} font-mono tracking-[0.3em]`}
            inputMode="numeric"
            maxLength={6}
            value={form.password}
            onChange={(e) => update("password", e.target.value.replace(/\D/g, "").slice(0, 6))}
            required
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Opening amount (₹)" id="nb-principal">
            <input
              id="nb-principal"
              className={`${inputClass} font-mono`}
              type="number"
              min="0"
              step="0.01"
              value={form.principal}
              onChange={(e) => update("principal", e.target.value)}
            />
          </Field>

          <Field label="Interest rate (%/mo)" id="nb-roi">
            <input
              id="nb-roi"
              className={`${inputClass} font-mono`}
              type="number"
              min="0"
              step="0.1"
              value={form.roiPercent}
              onChange={(e) => update("roiPercent", e.target.value)}
              required
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Billing day of month" id="nb-day" hint="1–28">
            <input
              id="nb-day"
              className={`${inputClass} font-mono`}
              type="number"
              min="1"
              max="28"
              value={form.billingDay}
              onChange={(e) => update("billingDay", e.target.value)}
              required
            />
          </Field>

          <Field label="Credit limit (₹)" id="nb-limit">
            <input
              id="nb-limit"
              className={`${inputClass} font-mono`}
              type="number"
              min="0"
              step="1000"
              value={form.creditLimit}
              onChange={(e) => update("creditLimit", e.target.value)}
            />
          </Field>
        </div>

        {error ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        ) : null}

        <div className="mt-1 flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Add borrower
          </Button>
        </div>
      </form>
    </Modal>
  );
}
