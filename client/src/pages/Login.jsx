import { useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import { Link2, Eye, EyeOff } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { apiErrorMessage } from "../lib/api";
import Field, { inputClass } from "../components/Field";
import Button from "../components/Button";

export default function Login() {
  const { user, login, loading } = useAuth();
  const navigate = useNavigate();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to={user.role === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!/^\d{10}$/.test(phone)) {
      setError("Enter a valid 10-digit phone number");
      return;
    }
    if (!/^\d{6}$/.test(password)) {
      setError("PIN must be exactly 6 digits");
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login(phone, password);
      navigate(loggedInUser.role === "admin" ? "/admin" : "/dashboard", { replace: true });
    } catch (err) {
      setError(apiErrorMessage(err, "Invalid phone or PIN"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="grid min-h-svh place-items-center bg-background px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex flex-col items-center gap-3 text-center">
          <span className="grid size-12 place-items-center rounded-xl bg-accent/15 text-accent">
            <Link2 size={24} strokeWidth={2.25} aria-hidden="true" />
          </span>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-foreground">Splice</h1>
            <p className="mt-1 text-sm text-muted-foreground">Fintech-grade tracking for personal loans.</p>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-6"
          noValidate
        >
          <Field label="Phone number" id="phone">
            <input
              id="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength={10}
              placeholder="9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              className={`${inputClass} font-mono`}
              required
            />
          </Field>

          <Field label="6-digit PIN" id="password">
            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                inputMode="numeric"
                autoComplete="current-password"
                maxLength={6}
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value.replace(/\D/g, "").slice(0, 6))}
                className={`${inputClass} pr-11 font-mono tracking-[0.3em]`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? "Hide PIN" : "Show PIN"}
                className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center text-muted-foreground hover:text-foreground"
              >
                {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
              </button>
            </div>
          </Field>

          {error ? (
            <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          ) : null}

          <Button type="submit" loading={submitting} className="w-full">
            Log in
          </Button>
        </form>
      </div>
    </div>
  );
}
