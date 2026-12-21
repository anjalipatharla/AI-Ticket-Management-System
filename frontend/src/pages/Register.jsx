
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

export default function Register() {
  const navigate = useNavigate();

  const API_BASE = "http://127.0.0.1:8000/api";

  const [form, setForm] = useState({
    first_name: "",
    last_name: "",
    username: "",
    email: "",
    password: "",
    confirm_password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  function clearAuthentication() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_role");
    localStorage.removeItem("user_profile");
  }

  function getErrorMessage(data) {
    if (typeof data === "string") return data;

    if (data.detail) return data.detail;

    const messages = [];

    Object.entries(data).forEach(([field, value]) => {
      const fieldName = field.replaceAll("_", " ");

      if (Array.isArray(value)) {
        messages.push(`${fieldName}: ${value.join(" ")}`);
      } else if (typeof value === "string") {
        messages.push(`${fieldName}: ${value}`);
      }
    });

    return messages.join(" ") || "Registration failed. Please try again.";
  }

  async function handleRegister(event) {
    event.preventDefault();
    setError("");

    if (form.password !== form.confirm_password) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE}/accounts/register/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          username: form.username.trim(),
          email: form.email.trim(),
          password: form.password,
          confirm_password: form.confirm_password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(getErrorMessage(data));
      }

      if (!data.access || !data.refresh) {
        throw new Error("Registration succeeded, but authentication tokens were not received.");
      }

      localStorage.setItem("access_token", data.access);
      localStorage.setItem("refresh_token", data.refresh);

      const profileResponse = await fetch(
        `${API_BASE}/accounts/profile/`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${data.access}`,
            "Content-Type": "application/json",
          },
        }
      );

      const profileData = await profileResponse.json();

      if (!profileResponse.ok) {
        throw new Error(
          profileData.detail || "Unable to retrieve your account profile."
        );
      }

      const role = profileData.role?.toUpperCase();

      if (role !== "CUSTOMER") {
        throw new Error("New registrations must have the CUSTOMER role.");
      }

      localStorage.setItem("user_role", role);
      localStorage.setItem("user_profile", JSON.stringify(profileData));

      navigate("/dashboard", { replace: true });
    } catch (err) {
      clearAuthentication();
      setError(
        err.message || "Unable to connect to the server. Please try again."
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-paper lg:grid lg:grid-cols-2">

      {/* Left branding section */}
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
            JOIN TICKETFLOW AI
          </span>

          <h1 className="mt-7 font-heading text-5xl font-extrabold leading-tight">
            Your support
            <span className="mt-2 block text-[#D18B6B]">
              starts here.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-sm leading-7 text-[#D4CABC]">
            Create your account and experience smarter ticket management,
            faster resolutions and seamless customer support.
          </p>

          <div className="mt-10 space-y-5">
            {[
              ["✦", "Intelligent ticket management"],
              ["◷", "Track your support requests"],
              ["✓", "Stay updated on resolutions"],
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

      {/* Registration form */}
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
              CREATE YOUR ACCOUNT
            </p>

            <h2 className="font-heading text-3xl font-extrabold tracking-tight text-charcoal">
              Get started with TicketFlow
            </h2>

            <p className="mt-3 text-sm leading-6 text-muted">
              Enter your details to create your customer account.
            </p>
          </div>

          <form onSubmit={handleRegister} className="space-y-4">

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="first_name" className="mb-2 block text-sm font-semibold text-charcoal">
                  First name
                </label>

                <input
                  id="first_name"
                  name="first_name"
                  type="text"
                  required
                  maxLength={150}
                  value={form.first_name}
                  onChange={handleChange}
                  placeholder="First name"
                  className="w-full rounded-xl border border-border bg-canvas px-4 py-3.5 text-sm text-charcoal outline-none transition placeholder:text-muted/70 focus:border-terracotta focus:ring-4 focus:ring-terracotta/10"
                />
              </div>

              <div>
                <label htmlFor="last_name" className="mb-2 block text-sm font-semibold text-charcoal">
                  Last name
                </label>

                <input
                  id="last_name"
                  name="last_name"
                  type="text"
                  maxLength={150}
                  value={form.last_name}
                  onChange={handleChange}
                  placeholder="Last name"
                  className="w-full rounded-xl border border-border bg-canvas px-4 py-3.5 text-sm text-charcoal outline-none transition placeholder:text-muted/70 focus:border-terracotta focus:ring-4 focus:ring-terracotta/10"
                />
              </div>
            </div>

            <div>
              <label htmlFor="username" className="mb-2 block text-sm font-semibold text-charcoal">
                Username
              </label>

              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                required
                maxLength={150}
                value={form.username}
                onChange={handleChange}
                placeholder="Choose a username"
                className="w-full rounded-xl border border-border bg-canvas px-4 py-3.5 text-sm text-charcoal outline-none transition placeholder:text-muted/70 focus:border-terracotta focus:ring-4 focus:ring-terracotta/10"
              />
            </div>

            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-semibold text-charcoal">
                Email address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="Enter your email address"
                className="w-full rounded-xl border border-border bg-canvas px-4 py-3.5 text-sm text-charcoal outline-none transition placeholder:text-muted/70 focus:border-terracotta focus:ring-4 focus:ring-terracotta/10"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-semibold text-charcoal">
                Password
              </label>

              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Create a password"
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
                Confirm password
              </label>

              <div className="relative">
                <input
                  id="confirm_password"
                  name="confirm_password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  required
                  value={form.confirm_password}
                  onChange={handleChange}
                  placeholder="Enter your password again"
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

            {error && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm leading-6 text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full rounded-xl bg-terracotta py-3.5 text-sm font-bold text-white shadow-lg shadow-terracotta/15 transition hover:bg-terracotta-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? "Creating account..." : "Create account"}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-muted">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-terracotta transition hover:text-terracotta-dark"
            >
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
