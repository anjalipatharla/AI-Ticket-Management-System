
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../../utils/api";
import {
  LayoutDashboard,
  Inbox,
  LogOut,
  RefreshCw,
  Ticket,
  Clock3,
  RotateCw,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Layers,
  ArrowUpRight,
  Headphones,
  Activity,
} from "lucide-react";

// API helper with automatic JWT refresh
async function fetchAPI(endpoint) {
  const response = await apiFetch(endpoint);

  const text = await response.text();
  let data;

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    throw new Error(`Invalid response from ${endpoint}`);
  }

  if (!response.ok) {
    throw new Error(
      data.detail ||
      data.message ||
      `Unable to load ${endpoint} (${response.status})`
    );
  }

  return data;
}

// Statistic Card
function StatCard({
  label,
  value,
  icon: Icon,
  description,
  delay = 0,
}) {
  return (
    <div
      className="agent-enter group rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-[#D18B6B] hover:shadow-lg"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-[#898477]">
          {label}
        </p>

        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F1E4D6] text-[#B64F32] transition duration-300 group-hover:scale-110 group-hover:bg-[#B64F32] group-hover:text-white">
          <Icon size={21} />
        </div>
      </div>

      <p className="mt-5 font-heading text-3xl font-extrabold text-[#34332F]">
        {value}
      </p>

      {description && (
        <p className="mt-2 text-xs text-[#898477]">
          {description}
        </p>
      )}
    </div>
  );
}

// Section Card
function SectionCard({
  title,
  subtitle,
  children,
  className = "",
}) {
  return (
    <section
      className={`agent-enter rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-5 shadow-sm transition-shadow duration-300 hover:shadow-md sm:p-6 ${className}`}
    >
      <div className="mb-5">
        <h2 className="font-heading text-base font-extrabold text-[#34332F]">
          {title}
        </h2>

        {subtitle && (
          <p className="mt-1 text-xs text-[#898477]">
            {subtitle}
          </p>
        )}
      </div>

      {children}
    </section>
  );
}

function Dashboard() {
  const [profile, setProfile] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [ticketAnalytics, setTicketAnalytics] = useState(null);
  const [slaAnalytics, setSlaAnalytics] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [pendingComplaints, setPendingComplaints] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Load dashboard data
  const loadDashboard = useCallback(async () => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    setLoading(true);
    setError("");

    try {
      const results = await Promise.all([
        fetchAPI("/accounts/profile/"),
        fetchAPI("/analytics/dashboard/"),
        fetchAPI("/analytics/tickets/"),
        fetchAPI("/analytics/sla/"),
        fetchAPI("/tickets/"),
        fetchAPI("/complaints/pending/"),
      ]);

      const [
        profileData,
        analyticsData,
        ticketAnalyticsData,
        slaData,
        ticketsData,
        complaintsData,
      ] = results;

      if (analyticsData.role !== "AGENT") {
        throw new Error(
          "This dashboard is only available to agents."
        );
      }

      setProfile(profileData);
      setAnalytics(analyticsData);
      setTicketAnalytics(ticketAnalyticsData);
      setSlaAnalytics(slaData);

      setTickets(
        Array.isArray(ticketsData)
          ? ticketsData
          : ticketsData.results || []
      );

      setPendingComplaints(
        Array.isArray(complaintsData)
          ? complaintsData
          : complaintsData.results || []
      );
    } catch (err) {
      console.error("Agent dashboard error:", err);
      setError(err.message || "Unable to load dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial dashboard loading
  useEffect(() => {
    Promise.resolve().then(() => loadDashboard());
  }, [loadDashboard]);

  // Sign out
  const signOut = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    window.location.href = "/login";
  };

  // Dashboard calculations
  const priorities = ticketAnalytics?.tickets_by_priority || {};
  const statuses = ticketAnalytics?.tickets_by_status || {};
  const categories = ticketAnalytics?.tickets_by_category || {};

  const totalTickets = ticketAnalytics?.total_tickets ?? 0;

  const priorityColors = {
    HIGH: "#B64F32",
    MEDIUM: "#D18B6B",
    LOW: "#A8A58D",
  };

  const statusColors = {
    OPEN: "bg-[#F1E4D6] text-[#963E27]",
    IN_PROGRESS: "bg-[#E8DDCA] text-[#6F624E]",
    RESOLVED: "bg-[#E7EBDD] text-[#596A49]",
    CLOSED: "bg-[#EAE7E0] text-[#686359]",
  };

  const priorityBadge = {
    HIGH: "bg-[#F5E2DA] text-[#A33E26]",
    MEDIUM: "bg-[#F6EBDD] text-[#95652C]",
    LOW: "bg-[#E9EBDD] text-[#63734F]",
  };

  const firstName =
    profile?.first_name || profile?.username || "Agent";

  const initials = profile?.first_name
    ? profile.first_name.charAt(0).toUpperCase()
    : "A";

  const formatDate = (date) => {
    if (!date) return "—";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="min-h-screen bg-[#F5F0E5] text-[#34332F]">
      <style>{`
        @keyframes agentFadeUp {
          from {
            opacity: 0;
            transform: translateY(14px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes agentProgress {
          from {
            width: 0;
          }
        }

        .agent-enter {
          opacity: 0;
          animation: agentFadeUp 0.55s ease forwards;
        }

        .agent-progress {
          animation: agentProgress 1s ease-out forwards;
        }

        .agent-delay-1 { animation-delay: 80ms; }
        .agent-delay-2 { animation-delay: 160ms; }
        .agent-delay-3 { animation-delay: 240ms; }
        .agent-delay-4 { animation-delay: 320ms; }

        @media (prefers-reduced-motion: reduce) {
          .agent-enter {
            opacity: 1;
            animation: none;
          }

          .agent-progress {
            animation: none;
          }

          * {
            scroll-behavior: auto !important;
            transition-duration: 0.01ms !important;
          }
        }
      `}</style>

      <div className="flex min-h-screen">

        {/* Desktop Sidebar */}
        <aside className="hidden w-64 shrink-0 flex-col border-r border-[#E3DBCD] bg-[#FFFCF6] p-5 md:flex">

          <Link
            to="/agent-dashboard"
            className="mb-10 flex items-center gap-3"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B64F32] text-white shadow-sm">
              <Headphones size={23} />
            </div>

            <div>
              <p className="font-heading text-base font-extrabold text-[#34332F]">
                TicketFlow AI
              </p>

              <p className="text-[11px] font-medium text-[#898477]">
                Support Management
              </p>
            </div>
          </Link>

          <p className="mb-3 px-3 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#A49D91]">
            Agent Workspace
          </p>

          <nav className="space-y-2">
            <Link
              to="/agent-dashboard"
              className="flex items-center gap-3 rounded-xl bg-[#B64F32] px-4 py-3 text-sm font-bold text-white shadow-sm"
            >
              <LayoutDashboard size={18} />
              Dashboard
            </Link>

            <Link
              to="/agent/pending-complaints"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#686359] transition duration-200 hover:bg-[#F5F0E5] hover:text-[#B64F32]"
            >
              <Inbox size={18} />
              Pending Complaints

              <span className="ml-auto rounded-full bg-[#F1E4D6] px-2.5 py-1 text-xs font-bold text-[#963E27]">
                {pendingComplaints.length}
              </span>
            </Link>

            <Link
              to="/agent/my-tickets"
              className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#686359] transition duration-200 hover:bg-[#F5F0E5] hover:text-[#B64F32]"
            >
              <Ticket size={18} />
              My Tickets
            </Link>
          </nav>

          <div className="mt-auto rounded-2xl border border-[#E3DBCD] bg-[#F5F0E5] p-4">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E8DDCA] text-[#B64F32]">
              <ShieldCheck size={19} />
            </div>

            <p className="mt-3 text-sm font-bold text-[#34332F]">
              Support Workspace
            </p>

            <p className="mt-1 text-xs leading-5 text-[#898477]">
              Review complaints and manage your assigned support tickets.
            </p>
          </div>

          <button
            type="button"
            onClick={signOut}
            className="mt-5 flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-[#A33E26] transition hover:bg-[#F5E2DA]"
          >
            <LogOut size={18} />
            Sign out
          </button>
        </aside>

        {/* Main Content */}
        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-7 lg:px-9 lg:py-9">

          {/* Mobile Header */}
          <div className="agent-enter mb-6 flex items-center justify-between rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-3 md:hidden">
            <Link
              to="/agent-dashboard"
              className="flex items-center gap-2"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#B64F32] text-white">
                <Headphones size={19} />
              </div>

              <span className="font-heading text-sm font-extrabold">
                TicketFlow AI
              </span>
            </Link>

            <button
              type="button"
              onClick={signOut}
              className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-[#A33E26] hover:bg-[#F5E2DA]"
            >
              <LogOut size={15} />
              Sign out
            </button>
          </div>

          {/* Mobile Navigation */}
          <nav className="agent-enter mb-6 flex gap-2 md:hidden">
            <Link
              to="/agent-dashboard"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#B64F32] px-3 py-3 text-xs font-bold text-white"
            >
              <LayoutDashboard size={16} />
              Dashboard
            </Link>

            <Link
              to="/agent/pending-complaints"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-3 py-3 text-xs font-bold text-[#686359]"
            >
              <Inbox size={16} />
              Complaints ({pendingComplaints.length})
            </Link>

            <Link
              to="/agent/my-tickets"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-3 py-3 text-xs font-bold text-[#686359]"
            >
              <Ticket size={16} />
              Tickets
            </Link>
          </nav>

          {/* Page Header */}
          <header className="agent-enter agent-delay-1 mb-8 flex flex-wrap items-center justify-between gap-4">

            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#B64F32]">
                {new Date().toLocaleDateString("en-IN", {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </p>

              <h1 className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-[#34332F] sm:text-3xl">
                Welcome back, {firstName}!
              </h1>

              <p className="mt-2 text-sm text-[#898477]">
                Here's your support workload and performance overview.
              </p>
            </div>

            <div className="flex items-center gap-3">

              {/* Refresh Button */}
              <button
                type="button"
                onClick={loadDashboard}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-4 py-3 text-sm font-bold text-[#686359] shadow-sm transition hover:border-[#D18B6B] hover:text-[#B64F32] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  size={16}
                  className={loading ? "animate-spin" : ""}
                />

                <span>
                  {loading ? "Refreshing..." : "Refresh"}
                </span>
              </button>

              <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#B64F32] font-heading text-base font-extrabold text-white shadow-sm">
                {initials}
              </div>

              {profile && (
                <div className="hidden sm:block">
                  <p className="text-sm font-bold text-[#34332F]">
                    {profile.first_name} {profile.last_name}
                  </p>

                  <p className="text-xs text-[#898477]">
                    {profile.role}
                  </p>
                </div>
              )}
            </div>
          </header>

          {/* Error */}
          {error && (
            <div className="agent-enter mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-[#FFF5F1] p-4 text-sm text-red-700">
              <span>{error}</span>

              <button
                type="button"
                onClick={loadDashboard}
                disabled={loading}
                className="font-bold underline"
              >
                Try again
              </button>
            </div>
          )}

          {/* Loading */}
          {loading && !analytics && (
            <div className="rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-12 text-center shadow-sm">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#E8DDCA] border-t-[#B64F32]" />

              <p className="mt-4 text-sm font-medium text-[#898477]">
                Loading your agent dashboard...
              </p>
            </div>
          )}

          {/* Dashboard */}
          {analytics && (
            <>

              {/* Welcome Banner */}
              <section className="agent-enter agent-delay-1 relative mb-8 overflow-hidden rounded-[22px] bg-[#34332F] p-6 text-[#FFFCF6] shadow-sm sm:p-8">

                <div className="pointer-events-none absolute -right-10 -top-20 h-64 w-64 rounded-full border-[35px] border-white/5" />

                <div className="pointer-events-none absolute -bottom-28 right-40 h-60 w-60 rounded-full bg-[#B64F32]/25 blur-3xl" />

                <div className="relative z-10 flex flex-wrap items-center justify-between gap-6">

                  <div>
                    <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold text-[#E8DDCA]">
                      <Activity size={14} />
                      AGENT WORKSPACE
                    </div>

                    <h2 className="mt-4 font-heading text-2xl font-extrabold sm:text-3xl">
                      Ready to help customers?
                    </h2>

                    <p className="mt-3 max-w-lg text-sm leading-6 text-[#D7D0C3]">
                      Review incoming complaints, manage assigned tickets,
                      and keep your support performance on track.
                    </p>
                  </div>

                  <Link
                    to="/agent/pending-complaints"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#B64F32] px-5 py-3 text-sm font-bold text-white shadow-sm transition duration-300 hover:-translate-y-0.5 hover:bg-[#963E27]"
                  >
                    Review Complaints
                    <ArrowUpRight size={17} />
                  </Link>

                </div>
              </section>

              {/* Ticket Statistics */}
              <section className="mb-8">

                <div className="agent-enter mb-4 flex items-center gap-2">
                  <Ticket size={19} className="text-[#B64F32]" />

                  <h2 className="font-heading text-lg font-extrabold text-[#34332F]">
                    My Ticket Overview
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                  <StatCard
                    label="Total Tickets"
                    value={analytics.total_tickets ?? 0}
                    icon={Layers}
                    description="Tickets assigned to you"
                    delay={80}
                  />

                  <StatCard
                    label="Open Tickets"
                    value={analytics.open_tickets ?? 0}
                    icon={Clock3}
                    description="Waiting for action"
                    delay={160}
                  />

                  <StatCard
                    label="In Progress"
                    value={analytics.in_progress_tickets ?? 0}
                    icon={RotateCw}
                    description="Currently being handled"
                    delay={240}
                  />

                  <StatCard
                    label="Resolved"
                    value={analytics.resolved_tickets ?? 0}
                    icon={CheckCircle2}
                    description="Successfully resolved"
                    delay={320}
                  />

                </div>
              </section>

              {/* Workload */}
              <section className="mb-8">

                <div className="agent-enter mb-4 flex items-center gap-2">
                  <Activity size={19} className="text-[#B64F32]" />

                  <h2 className="font-heading text-lg font-extrabold text-[#34332F]">
                    Workload & Escalations
                  </h2>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">

                  <StatCard
                    label="Pending Complaints"
                    value={pendingComplaints.length}
                    icon={Inbox}
                    description="Awaiting review"
                    delay={80}
                  />

                  <StatCard
                    label="Closed Tickets"
                    value={analytics.closed_tickets ?? 0}
                    icon={CheckCircle2}
                    description="Tickets closed"
                    delay={160}
                  />

                  <StatCard
                    label="Total Escalations"
                    value={analytics.total_escalations ?? 0}
                    icon={AlertTriangle}
                    description="Escalation records"
                    delay={240}
                  />

                  <StatCard
                    label="Breached SLAs"
                    value={analytics.breached_slas ?? 0}
                    icon={ShieldCheck}
                    description="Require attention"
                    delay={320}
                  />

                </div>
              </section>

              {/* SLA Performance */}
              {slaAnalytics && (
                <SectionCard
                  title="SLA Performance"
                  subtitle="Monitor your response and resolution compliance."
                  className="mb-8"
                >

                  <div className="grid grid-cols-1 gap-8 md:grid-cols-2">

                    {[
                      {
                        label: "Response SLA Compliance",
                        data: slaAnalytics.response_sla,
                      },
                      {
                        label: "Resolution SLA Compliance",
                        data: slaAnalytics.resolution_sla,
                      },
                    ].map((item) => {

                      const percentage = Math.min(
                        100,
                        Math.max(
                          0,
                          Number(item.data?.compliance_percentage ?? 0)
                        )
                      );

                      return (
                        <div key={item.label}>

                          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">

                            <p className="text-sm font-bold text-[#686359]">
                              {item.label}
                            </p>

                            <span className="font-heading text-xl font-extrabold text-[#B64F32]">
                              {item.data?.compliance_percentage ?? 0}%
                            </span>

                          </div>

                          <div className="h-3 overflow-hidden rounded-full bg-[#E8DDCA]">
                            <div
                              className="agent-progress h-full rounded-full bg-[#B64F32]"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>

                          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-xs text-[#898477]">

                            <span>
                              <span className="font-bold text-[#63734F]">
                                {item.data?.met ?? 0}
                              </span>{" "}
                              Met
                            </span>

                            <span>
                              <span className="font-bold text-[#B64F32]">
                                {item.data?.breached ?? 0}
                              </span>{" "}
                              Breached
                            </span>

                            <span>
                              <span className="font-bold text-[#686359]">
                                {item.data?.pending ?? 0}
                              </span>{" "}
                              Pending
                            </span>

                          </div>
                        </div>
                      );
                    })}

                  </div>
                </SectionCard>
              )}

              {/* Ticket Breakdown */}
              <section className="mb-8 grid grid-cols-1 gap-5 lg:grid-cols-2">

                {/* Tickets by Priority */}
                <SectionCard
                  title="Tickets by Priority"
                  subtitle="Distribution of your assigned ticket priorities."
                >

                  <div className="space-y-6">

                    {["HIGH", "MEDIUM", "LOW"].map((priority) => {

                      const value = priorities[priority] ?? 0;

                      const percentage =
                        totalTickets > 0
                          ? (value / totalTickets) * 100
                          : 0;

                      return (
                        <div key={priority}>

                          <div className="mb-2 flex items-center justify-between">

                            <span className="text-sm font-semibold text-[#686359]">
                              {priority}
                            </span>

                            <span className="text-sm font-extrabold text-[#34332F]">
                              {value}
                            </span>

                          </div>

                          <div className="h-2.5 overflow-hidden rounded-full bg-[#E8DDCA]">
                            <div
                              className="agent-progress h-full rounded-full"
                              style={{
                                width: `${percentage}%`,
                                backgroundColor: priorityColors[priority],
                              }}
                            />
                          </div>

                        </div>
                      );
                    })}

                  </div>
                </SectionCard>

                {/* Tickets by Status */}
                <SectionCard
                  title="Tickets by Status"
                  subtitle="Current status of your assigned tickets."
                >

                  {Object.keys(statuses).length === 0 ? (

                    <p className="py-6 text-center text-sm text-[#898477]">
                      No status data available.
                    </p>

                  ) : (

                    <div className="space-y-3">

                      {Object.entries(statuses).map(([status, count]) => (

                        <div
                          key={status}
                          className="flex items-center justify-between rounded-xl border border-[#E3DBCD] bg-[#F5F0E5]/60 px-4 py-3 transition duration-200 hover:border-[#D18B6B] hover:bg-[#F5F0E5]"
                        >

                          <span
                            className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                              statusColors[status] ||
                              "bg-[#EAE7E0] text-[#686359]"
                            }`}
                          >
                            {status.replaceAll("_", " ")}
                          </span>

                          <span className="font-heading text-lg font-extrabold text-[#34332F]">
                            {count}
                          </span>

                        </div>

                      ))}

                    </div>
                  )}

                </SectionCard>
              </section>

              {/* Tickets by Category */}
              <SectionCard
                title="Tickets by Category"
                subtitle="Understand the types of support requests you handle."
                className="mb-8"
              >

                {Object.keys(categories).length === 0 ? (

                  <p className="text-sm text-[#898477]">
                    No category data available.
                  </p>

                ) : (

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">

                    {Object.entries(categories).map(([category, count]) => (

                      <div
                        key={category}
                        className="rounded-xl border border-[#E3DBCD] bg-[#F5F0E5]/60 p-4 transition duration-300 hover:-translate-y-0.5 hover:border-[#D18B6B] hover:shadow-sm"
                      >

                        <div className="flex items-center justify-between">

                          <p className="text-xs font-bold uppercase tracking-wide text-[#898477]">
                            {category.replaceAll("_", " ")}
                          </p>

                          <Layers
                            size={16}
                            className="text-[#B64F32]"
                          />

                        </div>

                        <p className="mt-3 font-heading text-2xl font-extrabold text-[#34332F]">
                          {count}
                        </p>

                      </div>

                    ))}

                  </div>
                )}

              </SectionCard>

              {/* Assigned Tickets */}
              <section className="agent-enter overflow-hidden rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] shadow-sm transition-shadow duration-300 hover:shadow-md">

                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3DBCD] p-5 sm:p-6">

                  <div>

                    <div className="flex items-center gap-2">
                      <Ticket size={19} className="text-[#B64F32]" />

                      <h2 className="font-heading text-base font-extrabold text-[#34332F]">
                        My Assigned Tickets
                      </h2>
                    </div>

                    <p className="mt-1 text-xs text-[#898477]">
                      Your recently assigned support tickets.
                    </p>

                  </div>

                  <div className="flex items-center gap-3">

                    <span className="rounded-full bg-[#F1E4D6] px-3 py-1.5 text-xs font-bold text-[#963E27]">
                      {tickets.length} tickets
                    </span>

                    <Link
                      to="/agent/my-tickets"
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#B64F32] transition hover:text-[#963E27]"
                    >
                      View all
                      <ArrowUpRight size={15} />
                    </Link>

                  </div>
                </div>

                <div className="overflow-x-auto">

                  <table className="w-full min-w-[700px] text-left text-sm">

                    <thead className="bg-[#F5F0E5] text-[10px] font-bold uppercase tracking-wider text-[#898477]">

                      <tr>
                        <th className="px-5 py-4">Ticket</th>
                        <th className="px-5 py-4">Category</th>
                        <th className="px-5 py-4">Priority</th>
                        <th className="px-5 py-4">Status</th>
                        <th className="px-5 py-4">Created</th>
                      </tr>

                    </thead>

                    <tbody className="divide-y divide-[#E3DBCD]">

                      {tickets.length === 0 && (

                        <tr>
                          <td
                            colSpan="5"
                            className="px-5 py-12 text-center text-sm text-[#898477]"
                          >

                            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-[#F1E4D6] text-[#B64F32]">
                              <Ticket size={23} />
                            </div>

                            No assigned tickets found.

                          </td>
                        </tr>

                      )}

                      {tickets.slice(0, 5).map((ticket) => (

                        <tr
                          key={ticket.id}
                          className="transition-colors duration-200 hover:bg-[#F5F0E5]/60"
                        >

                          <td className="px-5 py-4">

                            <Link
                              to={`/tickets/${ticket.id}`}
                              className="font-bold text-[#B64F32] hover:underline"
                            >
                              {ticket.ticket_number}
                            </Link>

                            <p className="mt-1 max-w-[230px] truncate text-xs text-[#898477]">
                              {ticket.subject}
                            </p>

                          </td>

                          <td className="px-5 py-4 text-xs font-medium text-[#686359]">
                            {ticket.category?.replaceAll("_", " ") || "—"}
                          </td>

                          <td className="px-5 py-4">

                            <span
                              className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${
                                priorityBadge[ticket.priority] ||
                                "bg-[#EAE7E0] text-[#686359]"
                              }`}
                            >
                              {ticket.priority || "—"}
                            </span>

                          </td>

                          <td className="px-5 py-4">

                            <span
                              className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${
                                statusColors[ticket.status] ||
                                "bg-[#EAE7E0] text-[#686359]"
                              }`}
                            >
                              {ticket.status?.replaceAll("_", " ") || "—"}
                            </span>

                          </td>

                          <td className="px-5 py-4 text-xs text-[#898477]">
                            {formatDate(ticket.created_at)}
                          </td>

                        </tr>

                      ))}

                    </tbody>
                  </table>
                </div>
              </section>

            </>
          )}

          {/* Footer */}
          <footer className="mt-8 border-t border-[#E3DBCD] py-5 text-center">
            <p className="text-xs font-medium text-[#898477]">
              TicketFlow AI <span className="mx-1">·</span> Agent Workspace
            </p>
          </footer>

        </main>
      </div>
    </div>
  );
}

export default Dashboard;
