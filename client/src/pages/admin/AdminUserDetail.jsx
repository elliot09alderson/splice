import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Wallet, Percent, CalendarClock, Settings2, Receipt, History, BadgeCheck, Banknote } from "lucide-react";
import { api, apiErrorMessage } from "../../lib/api";
import { formatDate, formatMoney, TRANSACTION_LABELS } from "../../lib/format";
import AppHeader from "../../components/AppHeader";
import StatCard from "../../components/StatCard";
import TransactionTable from "../../components/TransactionTable";
import PaymentStatusBadge from "../../components/PaymentStatusBadge";
import Field, { inputClass } from "../../components/Field";
import Button from "../../components/Button";

const PAYMENT_STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "late", label: "Late (10% fee)" },
];

const TODAY = () => new Date().toISOString().slice(0, 10);

export default function AdminUserDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [transactions, setTransactions] = useState(null);
  const [loadError, setLoadError] = useState("");

  const [settings, setSettings] = useState(null);
  const [settingsError, setSettingsError] = useState("");
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState(false);

  const [newPassword, setNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);

  const [txForm, setTxForm] = useState({ type: "repayment", amount: "", note: "", date: TODAY() });
  const [txError, setTxError] = useState("");
  const [txSaving, setTxSaving] = useState(false);

  const [statusSaving, setStatusSaving] = useState(false);
  const [statusError, setStatusError] = useState("");
  const [lateFeeNotice, setLateFeeNotice] = useState("");

  async function load() {
    try {
      const { data } = await api.get(`/admin/users/${id}`);
      setUser(data.user);
      setTransactions(data.transactions);
      setSettings({
        roiPercent: data.user.roiPercent,
        billingDay: data.user.billingDay,
        isActive: data.user.isActive,
        phone: data.user.phone,
        creditLimit: data.user.creditLimit,
      });
    } catch (err) {
      setLoadError(apiErrorMessage(err, "Could not load this borrower"));
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function saveSettings(e) {
    e.preventDefault();
    setSettingsError("");
    setSettingsSaved(false);

    const roi = Number(settings.roiPercent);
    const day = Number(settings.billingDay);
    if (roi < 0) return setSettingsError("Interest rate cannot be negative");
    if (day < 1 || day > 28) return setSettingsError("Billing day must be between 1 and 28");
    if (!/^\d{10}$/.test(settings.phone)) return setSettingsError("Phone must be exactly 10 digits");
    const limit = Number(settings.creditLimit);
    if (limit < 0) return setSettingsError("Credit limit cannot be negative");

    setSettingsSaving(true);
    try {
      const { data } = await api.patch(`/admin/users/${id}`, {
        roiPercent: roi,
        billingDay: day,
        isActive: settings.isActive,
        phone: settings.phone,
        creditLimit: limit,
      });
      setUser(data.user);
      setSettingsSaved(true);
    } catch (err) {
      setSettingsError(apiErrorMessage(err, "Could not save settings"));
    } finally {
      setSettingsSaving(false);
    }
  }

  async function resetPassword(e) {
    e.preventDefault();
    setPasswordError("");
    setPasswordSaved(false);

    if (!/^\d{6}$/.test(newPassword)) return setPasswordError("PIN must be exactly 6 digits");

    setPasswordSaving(true);
    try {
      await api.patch(`/admin/users/${id}`, { password: newPassword });
      setNewPassword("");
      setPasswordSaved(true);
    } catch (err) {
      setPasswordError(apiErrorMessage(err, "Could not reset PIN"));
    } finally {
      setPasswordSaving(false);
    }
  }

  async function updatePaymentStatus(status) {
    setStatusError("");
    setLateFeeNotice("");
    setStatusSaving(true);
    try {
      const { data } = await api.patch(`/admin/users/${id}/payment-status`, { status });
      setUser(data.user);
      if (data.transaction) {
        setLateFeeNotice(`Late fee of ${formatMoney(data.transaction.amount)} applied automatically.`);
      }
      load();
    } catch (err) {
      setStatusError(apiErrorMessage(err, "Could not update payment status"));
    } finally {
      setStatusSaving(false);
    }
  }

  async function submitTransaction(e) {
    e.preventDefault();
    setTxError("");

    const amt = Number(txForm.amount);
    if (!amt || Number.isNaN(amt)) return setTxError("Enter an amount");
    if (txForm.type !== "adjustment" && amt <= 0) return setTxError("Amount must be positive");
    if (txForm.type === "adjustment" && !txForm.note.trim()) {
      return setTxError("Add a reason for this charge");
    }

    setTxSaving(true);
    try {
      const { data } = await api.post(`/admin/users/${id}/transactions`, {
        type: txForm.type,
        amount: amt,
        note: txForm.note.trim(),
        date: txForm.date,
      });
      setUser(data.user);
      setTxForm({ type: "repayment", amount: "", note: "", date: TODAY() });
      load();
    } catch (err) {
      setTxError(apiErrorMessage(err, "Could not record transaction"));
    } finally {
      setTxSaving(false);
    }
  }

  if (loadError) {
    return (
      <div className="min-h-svh bg-background">
        <AppHeader subtitle="Admin" />
        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
          <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {loadError}
          </p>
          <Button variant="secondary" className="mt-4" onClick={() => navigate("/admin")}>
            Back to overview
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-svh bg-background">
      <AppHeader subtitle="Admin" />

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <Link
          to="/admin"
          className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors duration-150 hover:text-foreground"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to overview
        </Link>

        {!user ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : (
          <>
            <h1 className="text-xl font-semibold text-foreground">{user.name}</h1>
            <p className="mt-1 font-mono text-sm text-muted-foreground">
              {user.phone}
              {user.disbursementDate ? ` · Disbursed ${formatDate(user.disbursementDate)}` : ""}
            </p>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard icon={Wallet} label="Outstanding principal" value={formatMoney(user.principal)} />
              <StatCard icon={Percent} label="Interest rate" value={`${user.roiPercent}% / month`} hint={`≈ ${formatMoney(user.interestDue)} this cycle`} />
              <StatCard icon={CalendarClock} label="Next due date" value={formatDate(user.dueDate)} tone="warning" />
              <StatCard
                icon={Banknote}
                label="Credit limit"
                value={formatMoney(user.creditLimit)}
                hint={`${formatMoney(Math.max(0, user.creditLimit - user.principal))} available`}
              />
            </div>

            <section className="mt-6 rounded-xl border border-border bg-surface p-5">
              <div className="mb-3 flex items-center gap-2">
                <BadgeCheck size={16} className="text-muted-foreground" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-foreground">This cycle's payment status</h2>
                <PaymentStatusBadge status={user.paymentStatus} />
              </div>
              <p className="mb-4 text-xs text-muted-foreground">
                Marking a cycle "Late" automatically charges a one-time 10% late fee on the outstanding
                principal and shows it on the borrower's dashboard.
              </p>
              <div className="flex flex-wrap gap-2">
                {PAYMENT_STATUSES.map((s) => (
                  <Button
                    key={s.value}
                    type="button"
                    variant={user.paymentStatus === s.value ? "primary" : "secondary"}
                    disabled={statusSaving}
                    onClick={() => updatePaymentStatus(s.value)}
                  >
                    {s.label}
                  </Button>
                ))}
              </div>
              {statusError ? (
                <p role="alert" className="mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {statusError}
                </p>
              ) : lateFeeNotice ? (
                <p className="mt-3 rounded-lg bg-warning/10 px-3 py-2 text-sm text-warning">{lateFeeNotice}</p>
              ) : null}
            </section>

            <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
              {/* Record transaction */}
              <section className="rounded-xl border border-border bg-surface p-5">
                <div className="mb-4 flex items-center gap-2">
                  <Receipt size={16} className="text-muted-foreground" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-foreground">Record a transaction</h2>
                </div>
                <form onSubmit={submitTransaction} className="flex flex-col gap-4" noValidate>
                  <Field label="Type" id="tx-type">
                    <select
                      id="tx-type"
                      className={inputClass}
                      value={txForm.type}
                      onChange={(e) => setTxForm((f) => ({ ...f, type: e.target.value }))}
                    >
                      {Object.entries(TRANSACTION_LABELS).map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Amount (₹)" id="tx-amount">
                      <input
                        id="tx-amount"
                        className={`${inputClass} font-mono`}
                        type="number"
                        min="0"
                        step="0.01"
                        value={txForm.amount}
                        onChange={(e) => setTxForm((f) => ({ ...f, amount: e.target.value }))}
                        required
                      />
                    </Field>
                    <Field label="Date" id="tx-date">
                      <input
                        id="tx-date"
                        className={`${inputClass} font-mono`}
                        type="date"
                        value={txForm.date}
                        onChange={(e) => setTxForm((f) => ({ ...f, date: e.target.value }))}
                        required
                      />
                    </Field>
                  </div>

                  <Field
                    label="Reason / note"
                    id="tx-note"
                    hint={txForm.type === "adjustment" ? "Required for late fees / other charges" : "Optional"}
                  >
                    <input
                      id="tx-note"
                      className={inputClass}
                      placeholder={txForm.type === "adjustment" ? "e.g. Late payment fee for October" : ""}
                      value={txForm.note}
                      onChange={(e) => setTxForm((f) => ({ ...f, note: e.target.value }))}
                    />
                  </Field>

                  {txError ? (
                    <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      {txError}
                    </p>
                  ) : null}

                  <Button type="submit" loading={txSaving} className="self-start">
                    Save transaction
                  </Button>
                </form>
              </section>

              {/* Settings */}
              <section className="rounded-xl border border-border bg-surface p-5">
                <div className="mb-4 flex items-center gap-2">
                  <Settings2 size={16} className="text-muted-foreground" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-foreground">Borrower settings</h2>
                </div>

                <form onSubmit={saveSettings} className="flex flex-col gap-4" noValidate>
                  <Field label="Phone number" id="set-phone" hint="Used to log in">
                    <input
                      id="set-phone"
                      className={`${inputClass} font-mono`}
                      inputMode="numeric"
                      maxLength={10}
                      value={settings.phone}
                      onChange={(e) => setSettings((s) => ({ ...s, phone: e.target.value.replace(/\D/g, "").slice(0, 10) }))}
                    />
                  </Field>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Interest rate (%/mo)" id="set-roi">
                      <input
                        id="set-roi"
                        className={`${inputClass} font-mono`}
                        type="number"
                        min="0"
                        step="0.1"
                        value={settings.roiPercent}
                        onChange={(e) => setSettings((s) => ({ ...s, roiPercent: e.target.value }))}
                      />
                    </Field>
                    <Field label="Billing day" id="set-day" hint="1–28">
                      <input
                        id="set-day"
                        className={`${inputClass} font-mono`}
                        type="number"
                        min="1"
                        max="28"
                        value={settings.billingDay}
                        onChange={(e) => setSettings((s) => ({ ...s, billingDay: e.target.value }))}
                      />
                    </Field>
                  </div>

                  <Field label="Credit limit (₹)" id="set-limit" hint="Max total principal this borrower can reach via requests">
                    <input
                      id="set-limit"
                      className={`${inputClass} font-mono`}
                      type="number"
                      min="0"
                      step="1000"
                      value={settings.creditLimit}
                      onChange={(e) => setSettings((s) => ({ ...s, creditLimit: e.target.value }))}
                    />
                  </Field>

                  <label className="flex items-center gap-2.5 text-sm text-foreground">
                    <input
                      type="checkbox"
                      className="size-4 accent-[#22c55e]"
                      checked={settings.isActive}
                      onChange={(e) => setSettings((s) => ({ ...s, isActive: e.target.checked }))}
                    />
                    Account active (can log in)
                  </label>

                  {settingsError ? (
                    <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      {settingsError}
                    </p>
                  ) : settingsSaved ? (
                    <p className="rounded-lg bg-accent/10 px-3 py-2 text-sm text-accent">Saved</p>
                  ) : null}

                  <Button type="submit" loading={settingsSaving} variant="secondary" className="self-start">
                    Save settings
                  </Button>
                </form>

                <form onSubmit={resetPassword} className="mt-6 flex flex-col gap-3 border-t border-border pt-5" noValidate>
                  <Field label="Reset 6-digit PIN" id="reset-pin" hint="Share the new PIN with the borrower">
                    <input
                      id="reset-pin"
                      className={`${inputClass} font-mono tracking-[0.3em]`}
                      inputMode="numeric"
                      maxLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    />
                  </Field>
                  {passwordError ? (
                    <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                      {passwordError}
                    </p>
                  ) : passwordSaved ? (
                    <p className="rounded-lg bg-accent/10 px-3 py-2 text-sm text-accent">PIN updated</p>
                  ) : null}
                  <Button type="submit" loading={passwordSaving} variant="secondary" className="self-start">
                    Reset PIN
                  </Button>
                </form>
              </section>
            </div>

            <div className="mt-8">
              <div className="mb-3 flex items-center gap-2">
                <History size={16} className="text-muted-foreground" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-foreground">Transaction history</h2>
              </div>
              <TransactionTable transactions={transactions} showAddedBy />
            </div>
          </>
        )}
      </main>
    </div>
  );
}
