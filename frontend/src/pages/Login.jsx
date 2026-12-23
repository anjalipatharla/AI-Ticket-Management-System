
import { useState, useEffect, useRef, useCallback } from "react";
import { useNavigate, Link } from "react-router-dom";

export default function Login() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();
  const googleButtonRef = useRef(null);

  const API_BASE = "http://127.0.0.1:8000/api";

  // Common function for saving tokens, fetching profile and redirecting.
  const completeLogin = useCallback(async (access, refresh) => {
    if (!access || !refresh) {
      throw new Error("Authentication tokens were not received.");
    }

    localStorage.setItem("access_token", access);
    localStorage.setItem("refresh_token", refresh);

    localStorage.removeItem("user_role");
    localStorage.removeItem("user_profile");

    const profileResponse = await fetch(
      `${API_BASE}/accounts/profile/`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${access}`,
          "Content-Type": "application/json",
        },
      }
    );

    const profileData = await profileResponse.json();

    if (!profileResponse.ok) {
      throw new Error(
        profileData.detail || "Unable to retrieve your user profile."
      );
    }

    const role = profileData.role?.toUpperCase();

    const dashboardRoutes = {
      CUSTOMER: "/dashboard",
      AGENT: "/agent-dashboard",
      ADMIN: "/admin-dashboard",
    };

    if (!role || !dashboardRoutes[role]) {
      throw new Error("Your account has an unrecognized user role.");
    }

    localStorage.setItem("user_role", role);
    localStorage.setItem("user_profile", JSON.stringify(profileData));

    navigate(dashboardRoutes[role], { replace: true });
  }, [navigate]);

  // Clear authentication data if login fails.
  function clearAuthentication() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_role");
    localStorage.removeItem("user_profile");
  }

  // Initialize Google Identity Services.
  useEffect(() => {
    let cancelled = false;

    const initializeGoogle = () => {
      if (cancelled) return;

      if (!window.google?.accounts?.id || !googleButtonRef.current) {
        return;
      }

      const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

      if (!clientId) {
        setError("Google sign-in is not configured in the frontend.");
        return;
      }

      window.google.accounts.id.initialize({
        client_id: clientId,

        callback: async (response) => {
          if (cancelled) return;

          setError("");
          setIsLoading(true);

          try {
            const googleResponse = await fetch(
              `${API_BASE}/accounts/google/`,
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  id_token: response.credential,
                }),
              }
            );

            const googleData = await googleResponse.json();

            if (!googleResponse.ok) {
              throw new Error(
                googleData.email?.[0] ||
                googleData.email ||
                googleData.id_token?.[0] ||
                googleData.id_token ||
                googleData.detail ||
                "Google sign-in failed."
              );
            }

            await completeLogin(
              googleData.access,
              googleData.refresh
            );
          } catch (err) {
            clearAuthentication();

            if (!cancelled) {
              setError(
                err.message || "Google sign-in failed. Please try again."
              );
            }
          } finally {
            if (!cancelled) {
              setIsLoading(false);
            }
          }
        },
      });

      googleButtonRef.current.innerHTML = "";

      window.google.accounts.id.renderButton(
        googleButtonRef.current,
        {
          theme: "outline",
          size: "large",
          shape: "rectangular",
          text: "continue_with",
          width: 380,
        }
      );
    };

    const googleScript = document.querySelector(
      'script[src="https://accounts.google.com/gsi/client"]'
    );

    if (window.google?.accounts?.id) {
      initializeGoogle();
    } else if (googleScript) {
      googleScript.addEventListener("load", initializeGoogle);
    }

    return () => {
      cancelled = true;
      googleScript?.removeEventListener("load", initializeGoogle);
    };
  }, [navigate, completeLogin]);

  // Existing username/password login.
  async function handleLogin(event) {
    event.preventDefault();

    setError("");
    setIsLoading(true);

    try {
      const loginResponse = await fetch(
        `${API_BASE}/accounts/login/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: email.trim(),
            password,
          }),
        }
      );

      const loginData = await loginResponse.json();

      if (!loginResponse.ok) {
        throw new Error(
          loginData.detail ||
          loginData.non_field_errors?.[0] ||
          "Invalid username/email or password."
        );
      }

      await completeLogin(
        loginData.access,
        loginData.refresh
      );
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
            AI-POWERED SUPPORT PLATFORM
          </span>

          <h1 className="mt-7 font-heading text-5xl font-extrabold leading-tight">
            Support made
            <span className="mt-2 block text-[#D18B6B]">
              smarter.
            </span>
          </h1>

          <p className="mt-6 max-w-md text-sm leading-7 text-[#D4CABC]">
            Simplify ticket management with intelligent automation,
            faster resolutions and seamless customer support.
          </p>

          <div className="mt-10 space-y-5">
            {[
              ["✦", "AI-powered ticket classification"],
              ["◷", "Smart SLA tracking and alerts"],
              ["✓", "One place for every conversation"],
            ].map(([symbol, label]) => (
              <div
                key={label}
                className="flex items-center gap-4 text-sm text-[#F5F0E5]"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B64F32]/25 text-[#E8B49E]">
                  {symbol}
                </span>
                {label}
              </div>
            ))}
          </div>

          <div className="mt-12 rounded-2xl border border-white/10 bg-white/5 p-5">
            <p className="font-heading text-lg font-semibold text-[#E8B49E]">
              Every ticket matters.
            </p>

            <p className="mt-2 text-sm leading-6 text-[#D4CABC]">
              Bring customers, agents and administrators together
              in one intelligent workspace.
            </p>
          </div>
        </div>

        <p className="relative z-10 text-xs text-[#A8A58D]">
          © 2026 TicketFlow AI. All rights reserved.
        </p>
      </section>

      {/* Right login section */}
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

          <div className="mb-9">
            <p className="mb-3 text-xs font-bold tracking-[0.18em] text-terracotta">
              WELCOME BACK
            </p>

            <h2 className="font-heading text-3xl font-extrabold tracking-tight text-charcoal">
              Sign in to your account
            </h2>

            <p className="mt-3 text-sm leading-6 text-muted">
              Enter your credentials to access your workspace.
            </p>
          </div>

          {/* Username/password form */}
          <form onSubmit={handleLogin} className="space-y-5">

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-charcoal"
              >
                Email or username
              </label>

              <input
                id="email"
                type="text"
                autoComplete="username"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Enter your email or username"
                className="w-full rounded-xl border border-border bg-canvas px-4 py-3.5 text-sm text-charcoal outline-none transition placeholder:text-muted/70 focus:border-terracotta focus:ring-4 focus:ring-terracotta/10"
              />
            </div>

            <div>
              <div className="mb-2 flex items-center justify-between">
                <label
                  htmlFor="password"
                  className="text-sm font-semibold text-charcoal"
                >
                  Password
                </label>

                <Link
                  to="/forgot-password"
                  className="text-sm font-semibold text-terracotta transition hover:text-terracotta-dark"
                >
                  Forgot password?
                </Link>
              </div>

              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  className="w-full rounded-xl border border-border bg-canvas px-4 py-3.5 pr-16 text-sm text-charcoal outline-none transition placeholder:text-muted/70 focus:border-terracotta focus:ring-4 focus:ring-terracotta/10"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-muted transition hover:text-terracotta"
                >
                  {showPassword ? "Hide" : "Show"}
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
              {isLoading ? "Signing in..." : "Sign in"}
            </button>

          </form>

          {/* Google sign-in */}
          <div className="my-7 flex items-center gap-4">
            <div className="h-px flex-1 bg-border" />

            <span className="text-xs font-semibold tracking-wider text-muted">
              OR CONTINUE WITH
            </span>

            <div className="h-px flex-1 bg-border" />
          </div>
          <p className="mt-6 text-center text-sm text-muted">
  Don't have an account?{" "}
  <Link
    to="/register"
    className="font-semibold text-terracotta hover:text-terracotta-dark"
  >
    Create an account
  </Link>
</p>

          <div
            ref={googleButtonRef}
            className="flex min-h-11 w-full justify-center"
          ></div>

          {isLoading && (
            <p className="mt-3 text-center text-sm text-muted">
              Signing in...
            </p>
          )}

          <p className="mt-8 text-center text-sm text-muted">
            New customers can create an account by continuing with Google.
          </p>

          <p className="mt-12 text-center text-xs text-muted">
            Secure access · AI-powered support management
          </p>

        </div>
      </main>
    </div>
  );
}
