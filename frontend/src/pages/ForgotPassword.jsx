
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function ForgotPassword() {
  const API_BASE = "http://127.0.0.1:8000/api";
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [uid, setUid] = useState("");
  const [token, setToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  function getErrorMessage(data) {
    if (typeof data === "string") return data;
    if (data.detail) return data.detail;

    return Object.entries(data)
      .map(([field, value]) => {
        const fieldName = field.replaceAll("_", " ");
        return `${fieldName}: ${Array.isArray(value) ? value.join(" ") : value}`;
      })
      .join(" ") || "Something went wrong. Please try again.";
  }

  async function handleEmailSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setIsLoading(true);

    try {
      const response = await fetch(
        `${API_BASE}/accounts/forgot-password/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: email.trim() }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      setMessage(data.message);
      setStep(2);
    } catch (err) {
      setError(err.message || "Unable to process your request.");
    } finally {
      setIsLoading(false);
    }
  }

  async function handleResetSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(
        `${API_BASE}/accounts/reset-password/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            uid: uid.trim(),
            token: token.trim(),
            new_password: newPassword,
            confirm_password: confirmPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      setMessage("Your password has been reset successfully. You can now sign in.");
      setStep(3);
    } catch (err) {
      setError(err.message || "Unable to reset your password.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-2">

      {/* Branding section */}
      <section className="relative hidden min-h-screen overflow-hidden bg-[#34332F] px-12 py-12 text-[#FFFCF6] lg:flex lg:flex-col">
        <div className="absolute -left-32 top-40 h-80 w-80 rounded-full bg-[#B64F32]/20 blur-3xl" />
        <div className="absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-[#D18B6B]/15 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B64F32] text-xl font-bold">
            T
          </div>
          <span className="font-heading text-xl font-bold tracking-wide">
            TicketFlow AI
          </span>
        </div>

        <div className="relative z-10 my-auto max-w-lg">
          <span className="inline-flex rounded-full border border-[#D18B6B]/40 bg-[#B64F32]/20 px-4 py-2 text-xs font-semibold tracking-wider text-[#E8B49E]">
            ACCOUNT SECURITY
          </span>

          <h1 className="mt-7 font-heading text-5xl font-extrabold leading-tight">
            Your account,
            <span className="mt-2 block text-[#D18B6B]">
              always secure.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-sm leading-7 text-[#D4CABC]">
            Recover access to your TicketFlow AI account through
            our password reset process.
          </p>

          <div className="mt-10 space-y-5">
            {[
              ["✓", "Verify your registered email"],
              ["✦", "Use your secure reset token"],
              ["◷", "Create a new password"],
            ].map(([symbol, label]) => (
              <div key={label} className="flex items-center gap-4 text-sm text-[#F5F0E5]">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B64F32]/25 text-[#E8B49E]">
                  {symbol}
                </span>
                {label}
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-xs text-[#A8A58D]">
          © 2026 TicketFlow AI. All rights reserved.
        </p>
      </section>

      {/* Password recovery section */}
      <main className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">

          <div className="mb-10 lg:hidden">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-terracotta text-lg font-bold text-white">
                T
              </div>
              <span className="font-heading text-xl font-bold text-charcoal">
                TicketFlow AI
              </span>
            </div>
          </div>

          <div className="mb-8">
            <p className="mb-3 text-xs font-bold tracking-[0.18em] text-terracotta">
              {step === 1 ? "ACCOUNT RECOVERY" : step === 2 ? "RESET PASSWORD" : "SUCCESS"}
            </p>

            <h2 className="font-heading text-3xl font-extrabold tracking-tight text-charcoal">
              {step === 1
                ? "Forgot your password?"
                : step === 2
                  ? "Create a new password"
                  : "Password updated"}
            </h2>

            <p className="mt-3 text-sm leading-6 text-muted">
              {step === 1
                ? "Enter your registered email to receive password reset instructions."
                : step === 2
                  ? "Enter the UID and token from your password reset email."
                  : "Your account password has been changed successfully."}
            </p>
          </div>

          {step === 1 && (
            <form onSubmit={handleEmailSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-semibold text-charcoal">
                  Registered email address
                </label>

                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="Enter your registered email"
                  className="w-full rounded-xl border border-border bg-canvas px-4 py-3.5 text-sm text-charcoal outline-none transition placeholder:text-muted/70 focus:border-terracotta focus:ring-4 focus:ring-terracotta/10"
                />
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-xl bg-terracotta py-3.5 text-sm font-bold text-white shadow-lg shadow-terracotta/15 transition hover:bg-terracotta-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? "Sending instructions..." : "Send reset instructions"}
              </button>
            </form>
          )}

          {step === 2 && (
            <form onSubmit={handleResetSubmit} className="space-y-5">

              <div className="rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] p-4 text-sm leading-6 text-muted">
                Check your email for the password reset message. Copy its UID and Token into the fields below.
              </div>

              <div>
                <label htmlFor="uid" className="mb-2 block text-sm font-semibold text-charcoal">
                  Reset UID
                </label>
                <input
                  id="uid"
                  type="text"
                  required
                  value={uid}
                  onChange={(event) => setUid(event.target.value)}
                  placeholder="Enter UID from email"
                  className="w-full rounded-xl border border-border bg-canvas px-4 py-3.5 text-sm text-charcoal outline-none transition placeholder:text-muted/70 focus:border-terracotta focus:ring-4 focus:ring-terracotta/10"
                />
              </div>

              <div>
                <label htmlFor="token" className="mb-2 block text-sm font-semibold text-charcoal">
                  Reset token
                </label>
                <input
                  id="token"
                  type="text"
                  required
                  value={token}
                  onChange={(event) => setToken(event.target.value)}
                  placeholder="Enter token from email"
                  className="w-full rounded-xl border border-border bg-canvas px-4 py-3.5 text-sm text-charcoal outline-none transition placeholder:text-muted/70 focus:border-terracotta focus:ring-4 focus:ring-terracotta/10"
                />
              </div>

              <div>
                <label htmlFor="new_password" className="mb-2 block text-sm font-semibold text-charcoal">
                  New password
                </label>
                <div className="relative">
                  <input
                    id="new_password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    placeholder="Enter new password"
                    className="w-full rounded-xl border border-border bg-canvas px-4 py-3.5 pr-16 text-sm text-charcoal outline-none transition placeholder:text-muted/70 focus:border-terracotta focus:ring-4 focus:ring-terracotta/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-muted hover:text-terracotta"
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="confirm_password" className="mb-2 block text-sm font-semibold text-charcoal">
                  Confirm new password
                </label>
                <div className="relative">
                  <input
                    id="confirm_password"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Enter new password again"
                    className="w-full rounded-xl border border-border bg-canvas px-4 py-3.5 pr-16 text-sm text-charcoal outline-none transition placeholder:text-muted/70 focus:border-terracotta focus:ring-4 focus:ring-terracotta/10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-muted hover:text-terracotta"
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full rounded-xl bg-terracotta py-3.5 text-sm font-bold text-white shadow-lg shadow-terracotta/15 transition hover:bg-terracotta-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isLoading ? "Resetting password..." : "Reset password"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setStep(1);
                  setError("");
                  setMessage("");
                }}
                className="w-full text-sm font-semibold text-muted hover:text-terracotta"
              >
                Use a different email
              </button>
            </form>
          )}

          {step === 3 && (
            <button
              type="button"
              onClick={() => navigate("/login", { replace: true })}
              className="w-full rounded-xl bg-terracotta py-3.5 text-sm font-bold text-white transition hover:bg-terracotta-dark"
            >
              Back to sign in
            </button>
          )}

          {error && (
            <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
              {error}
            </p>
          )}

          {message && (
            <p className="mt-5 rounded-xl border border-[#D7E6D5] bg-[#F0F7EF] px-4 py-3 text-sm leading-6 text-[#38613A]">
              {message}
            </p>
          )}

          <p className="mt-8 text-center text-sm text-muted">
            Remember your password?{" "}
            <Link to="/login" className="font-semibold text-terracotta hover:text-terracotta-dark">
              Sign in
            </Link>
          </p>

          <p className="mt-10 text-center text-xs text-muted">
            Secure access · AI-powered support management
          </p>
        </div>
      </main>
    </div>
  );
}
