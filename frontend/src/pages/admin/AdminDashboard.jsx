
import { useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  LayoutDashboard,
  Ticket,
  Users,
  AlertTriangle,
  MessageSquare,
  RefreshCw,
  LogOut,
  ChevronRight,
  ShieldCheck,
  Activity,
} from "lucide-react";
import { apiFetch } from "../../utils/api";

function StatCard({ title, value, subtitle, icon: Icon, tone = "clay", delay = 0 }) {
  const tones = {
    clay: "bg-[#F0E5D6] text-[#B64F32]",
    rose: "bg-[#F4E2DA] text-[#A54E35]",
    sand: "bg-[#F5EBD7] text-[#96713C]",
    sage: "bg-[#E5EBD9] text-[#536442]",
  };

  return (
    <article
      className="admin-card group rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#D5B7A4] hover:shadow-[0_14px_30px_rgba(75,55,35,0.09)]"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-semibold text-[#898477]">{title}</p>
        <span
          className={`flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:rotate-[-5deg] group-hover:scale-110 ${tones[tone]}`}
        >
          <Icon size={19} strokeWidth={1.8} />
        </span>
      </div>

      <p className="mt-5 font-heading text-3xl font-extrabold tracking-tight text-[#34332F]">
        {value ?? "—"}
      </p>

      <p className="mt-1 text-xs text-[#898477]">{subtitle}</p>
    </article>
  );
}

function Section({ title, subtitle, children, className = "", delay = 0 }) {
  return (
    <section
      className={`admin-section rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-5 sm:p-6 ${className}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="mb-5">
        <h2 className="font-heading text-lg font-extrabold text-[#34332F]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 text-sm text-[#898477]">{subtitle}</p>
        )}
      </div>
      {children}
    </section>
  );
}

function StatusBadge({ value }) {
  const styles = {
    OPEN: "bg-[#F4E2DA] text-[#A54E35]",
    IN_PROGRESS: "bg-[#F5EBD7] text-[#96713C]",
    RESOLVED: "bg-[#E5EBD9] text-[#536442]",
    CLOSED: "bg-[#EEEAE2] text-[#70695E]",
    HIGH: "bg-[#F4E2DA] text-[#A54E35]",
    MEDIUM: "bg-[#F5EBD7] text-[#96713C]",
    LOW: "bg-[#E5EBD9] text-[#536442]",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
        styles[value] || "bg-[#EEEAE2] text-[#70695E]"
      }`}
    >
      {(value || "UNKNOWN").replaceAll("_", " ")}
    </span>
  );
}

function SlaSection({ title, subtitle, data, delay = 0 }) {
  const percentage = Math.min(
    100,
    Math.max(0, Number(data?.compliance_percentage) || 0)
  );

  return (
    <Section title={title} subtitle={subtitle} delay={delay}>
      <div className="flex items-end justify-between gap-3">
        <p className="font-heading text-3xl font-extrabold text-[#B64F32]">
          {percentage}%
        </p>
        <p className="text-xs text-[#898477]">Compliance</p>
      </div>

      <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-[#E8DDCA]">
        <div
          className="sla-progress h-full rounded-full bg-[#A8A58D]"
          style={{
            width: `${percentage}%`,
            animationDelay: "350ms",
          }}
        />
      </div>

      <div className="mt-5 grid grid-cols-3 gap-2 text-center">
        {[
          ["Met", data?.met],
          ["Breached", data?.breached],
          ["Pending", data?.pending],
        ].map(([label, value], index) => (
          <div
            key={label}
            className="rounded-xl bg-[#F5F0E5] p-3 transition-all duration-300 hover:-translate-y-1 hover:bg-[#F0E8D9]"
            style={{ animationDelay: `${index * 80}ms` }}
          >
            <p className="font-heading text-lg font-bold text-[#34332F]">
              {value ?? 0}
            </p>
            <p className="text-xs text-[#898477]">{label}</p>
          </div>
        ))}
      </div>
    </Section>
  );
}

export default function AdminDashboard() {
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState(null);
  const [agents, setAgents] = useState([]);
  const [trends, setTrends] = useState(null);
  const [tickets, setTickets] = useState([]);
  const [sla, setSla] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [adminName, setAdminName] = useState("Administrator");

  async function fetchData(isRefresh = false) {
    const token = localStorage.getItem("access_token");

    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      async function get(endpoint) {
        const response = await apiFetch(endpoint, {
          headers: {
            "Content-Type": "application/json",
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || `Request failed: ${endpoint}`);
        }

        return data;
      }

      const [
        profileData,
        dashboardData,
        agentsData,
        trendsData,
        ticketsData,
        slaData,
      ] = await Promise.all([
        get("/accounts/profile/"),
        get("/analytics/dashboard/"),
        get("/analytics/agents/"),
        get("/analytics/trends/?days=7"),
        get("/tickets/"),
        get("/analytics/sla/"),
      ]);

      if (profileData.role !== "ADMIN" || dashboardData.role !== "ADMIN") {
        navigate("/login", { replace: true });
        return;
      }

      setAdminName(
        profileData.first_name || profileData.username || "Administrator"
      );

      setDashboard(dashboardData);
      setAgents(agentsData.agents || []);
      setTrends(trendsData);

      setTickets(
        Array.isArray(ticketsData)
          ? ticketsData
          : ticketsData.results || []
      );

      setSla(slaData);
    } catch (err) {
      setError(err.message || "Unable to load admin dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  useEffect(() => {
    Promise.resolve().then(() => fetchData());
    // fetchData is intentionally called once when the dashboard mounts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleLogout() {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_role");
    localStorage.removeItem("user_profile");

    navigate("/login", { replace: true });
  }

  const maxTrend = Math.max(
    1,
    ...Object.values(trends?.tickets_created || {}),
    ...Object.values(trends?.complaints_created || {})
  );

  const recentTickets = tickets.slice(0, 6);

  const workload = [
    ["Open Tickets", dashboard?.open_tickets],
    ["In Progress", dashboard?.in_progress_tickets],
    ["Resolved", dashboard?.resolved_tickets],
    ["Closed", dashboard?.closed_tickets],
    ["Pending Complaints", dashboard?.pending_complaints],
    ["Converted Complaints", dashboard?.converted_complaints],
    ["Total Escalations", dashboard?.total_escalations],
    ["Total Complaints", dashboard?.total_complaints],
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F0E5]">
        <div className="text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#E3DBCD] border-t-[#B64F32]" />
          <p className="mt-4 text-sm text-[#898477]">
            Loading Admin Workspace...
          </p>
        </div>
      </div>
    );
  }

  if (error && !dashboard) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F0E5] p-5">
        <div className="w-full max-w-md rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-7 text-center">
          <AlertTriangle className="mx-auto text-[#B64F32]" size={32} />
          <h2 className="mt-4 font-heading text-xl font-bold text-[#34332F]">
            Dashboard could not load
          </h2>
          <p className="mt-2 text-sm text-[#898477]">{error}</p>
          <button
            onClick={() => fetchData(true)}
            className="mt-5 rounded-xl bg-[#B64F32] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#963E27]"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F0E5] text-[#34332F] lg:flex">
      <style>{`
        @keyframes adminFadeUp {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes bannerFloat {
          0%, 100% {
            transform: translateY(0) scale(1);
          }
          50% {
            transform: translateY(-9px) scale(1.025);
          }
        }

        @keyframes bannerAppear {
          from {
            opacity: 0;
            transform: translateX(18px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }

        @keyframes progressGrow {
          from {
            transform: scaleX(0);
          }
          to {
            transform: scaleX(1);
          }
        }

        .admin-enter {
          animation: adminFadeUp 550ms cubic-bezier(.2,.7,.2,1) both;
        }

        .admin-card,
        .admin-section {
          animation: adminFadeUp 600ms cubic-bezier(.2,.7,.2,1) both;
        }

        .admin-banner-decoration {
          animation: bannerFloat 8s ease-in-out infinite;
          transform-origin: center;
        }

        .admin-banner-icon {
          animation: bannerAppear 650ms ease-out 250ms both;
        }

        .sla-progress {
          transform-origin: left;
          animation: progressGrow 1s cubic-bezier(.2,.7,.2,1) both;
        }

        .admin-nav-link {
          transition:
            background-color 220ms ease,
            color 220ms ease,
            transform 220ms ease,
            box-shadow 220ms ease;
        }

        .admin-nav-link:hover {
          transform: translateX(3px);
        }

        .admin-workload-item {
          transition:
            background-color 220ms ease,
            transform 220ms ease;
        }

        .admin-workload-item:hover {
          transform: translateY(-3px);
        }

        .admin-agent-card {
          transition:
            background-color 220ms ease,
            border-color 220ms ease,
            transform 220ms ease,
            box-shadow 220ms ease;
        }

        .admin-agent-card:hover {
          transform: translateY(-2px);
          border-color: #D5B7A4;
          box-shadow: 0 8px 20px rgba(75,55,35,0.05);
        }

        .admin-table-row {
          transition: background-color 180ms ease;
        }

        @media (prefers-reduced-motion: reduce) {
          .admin-enter,
          .admin-card,
          .admin-section,
          .admin-banner-decoration,
          .admin-banner-icon,
          .sla-progress {
            animation: none !important;
          }

          .admin-card,
          .admin-section,
          .admin-nav-link,
          .admin-workload-item,
          .admin-agent-card,
          .admin-table-row {
            transition: none !important;
          }
        }
      `}</style>

      {/* Sidebar */}
      <aside className="flex w-full shrink-0 flex-col border-b border-[#E3DBCD] bg-[#EDE6D8] px-5 py-5 lg:fixed lg:inset-y-0 lg:w-[250px] lg:border-b-0 lg:border-r lg:px-5 lg:py-7">
        <Link
          to="/admin-dashboard"
          className="mb-6 flex items-center gap-3 lg:mb-12"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B64F32] text-white shadow-sm transition-transform duration-300 hover:rotate-[-5deg] hover:scale-105">
            <ShieldCheck size={22} />
          </span>

          <span>
            <span className="block font-heading text-lg font-extrabold tracking-tight">
              TicketFlow<span className="text-[#B64F32]"> AI</span>
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[2px] text-[#898477]">
              Admin workspace
            </span>
          </span>
        </Link>

        <p className="mb-3 hidden px-3 text-[10px] font-bold uppercase tracking-[2px] text-[#898477] lg:block">
          Workspace
        </p>

        <nav className="flex gap-2 overflow-x-auto pb-1 lg:flex-1 lg:flex-col lg:overflow-visible">
          <Link
            to="/admin-dashboard"
            className="admin-nav-link flex shrink-0 items-center gap-3 rounded-xl bg-[#B64F32] px-4 py-3 text-sm font-semibold text-white shadow-sm shadow-[#B64F32]/15 hover:bg-[#963E27]"
          >
            <LayoutDashboard size={18} />
            Dashboard
            <span className="ml-auto hidden h-1.5 w-1.5 rounded-full bg-[#F5D5A9] lg:block" />
          </Link>
        </nav>

        <div className="mt-5 flex items-center justify-between gap-3 border-t border-[#DCD2C1] pt-4 lg:mt-auto lg:block lg:pt-5">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-[#34332F]">
              {adminName}
            </p>
            <p className="mt-1 text-xs uppercase tracking-wide text-[#898477]">
              Admin
            </p>
          </div>

          <button
            onClick={handleLogout}
            className="admin-nav-link flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-[#A54E35] hover:bg-[#F4E2DA]"
          >
            <LogOut size={17} />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:ml-[250px] lg:px-9 lg:py-9">
        {/* Header */}
        <header className="admin-enter mb-8 flex flex-wrap items-center justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[1.5px] text-[#898477]">
              System administration
            </p>

            <h1 className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-[#34332F] sm:text-3xl">
              Welcome back, {adminName}.
            </h1>

            <p className="mt-2 text-sm text-[#898477]">
              Monitor your support system and manage overall performance.
            </p>
          </div>

          <button
            onClick={() => fetchData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-2 rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-4 py-3 text-sm font-semibold text-[#34332F] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#B64F32] hover:shadow-sm disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={refreshing ? "animate-spin" : ""}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </header>

        {error && (
          <div className="mb-5 rounded-xl border border-[#E7C7B9] bg-[#F8E9E2] p-4 text-sm text-[#A54E35]">
            {error}
          </div>
        )}

        {/* Hero banner */}
        <section
          className="admin-enter relative mb-8 overflow-hidden rounded-[22px] bg-[#B64F32] p-6 text-white shadow-lg shadow-[#8E452E]/10 sm:p-9"
          style={{ animationDelay: "100ms" }}
        >
          <div className="admin-banner-decoration pointer-events-none absolute -right-14 -top-24 h-64 w-64 rounded-full border-[34px] border-white/[0.07]" />

          <div className="admin-banner-decoration pointer-events-none absolute -bottom-28 right-48 h-48 w-48 rounded-full border-[25px] border-white/[0.06]" />

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-5">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[2px] text-[#F3D4C5]">
                Admin control center
              </p>

              <h2 className="mt-4 font-heading text-2xl font-extrabold leading-tight sm:text-3xl">
                Your support system at a glance.
              </h2>

              <p className="mt-3 max-w-xl text-sm leading-6 text-[#F5DED4]">
                Track tickets, complaints, agent workload, escalations and SLA
                performance from one workspace.
              </p>
            </div>

            <div className="admin-banner-icon flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-white">
              <Activity size={34} strokeWidth={1.7} />
            </div>
          </div>
        </section>

        {/* System overview */}
        <section className="mb-8">
          <div className="admin-enter mb-5" style={{ animationDelay: "180ms" }}>
            <p className="text-[10px] font-bold uppercase tracking-[2px] text-[#B64F32]">
              At a glance
            </p>
            <h2 className="mt-1 font-heading text-xl font-extrabold">
              System overview
            </h2>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Total Tickets"
              value={dashboard?.total_tickets}
              subtitle="Across the entire system"
              icon={Ticket}
              tone="clay"
              delay={100}
            />

            <StatCard
              title="Total Complaints"
              value={dashboard?.total_complaints}
              subtitle="Customer-submitted complaints"
              icon={MessageSquare}
              tone="rose"
              delay={170}
            />

            <StatCard
              title="Total Agents"
              value={agents.length}
              subtitle="Registered support agents"
              icon={Users}
              tone="sand"
              delay={240}
            />

            <StatCard
              title="Breached SLAs"
              value={dashboard?.breached_slas}
              subtitle="Require attention"
              icon={AlertTriangle}
              tone="sage"
              delay={310}
            />
          </div>
        </section>

        {/* System workload */}
        <Section
          title="System Workload"
          subtitle="Current ticket and complaint activity."
          className="mb-7"
          delay={250}
        >
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {workload.map(([label, value], index) => (
              <div
                key={label}
                className="admin-workload-item rounded-xl bg-[#F5F0E5] p-4 hover:bg-[#F0E8D9]"
                style={{ animationDelay: `${index * 60}ms` }}
              >
                <p className="text-xs font-medium text-[#898477]">{label}</p>
                <p className="mt-2 font-heading text-2xl font-extrabold text-[#34332F]">
                  {value ?? "—"}
                </p>
              </div>
            ))}
          </div>
        </Section>

        {/* SLA sections */}
        <div className="mb-7 grid gap-5 xl:grid-cols-2">
          <SlaSection
            title="Response SLA"
            subtitle="First-response compliance across the system."
            data={sla?.response_sla}
            delay={300}
          />

          <SlaSection
            title="Resolution SLA"
            subtitle="Ticket-resolution compliance across the system."
            data={sla?.resolution_sla}
            delay={380}
          />
        </div>

        {/* Agent performance */}
        <Section
          title="Agent Performance"
          subtitle="Compare assigned tickets and workload for each agent."
          className="mb-7"
          delay={420}
        >
          {agents.length === 0 ? (
            <p className="py-6 text-center text-sm text-[#898477]">
              No agent performance data available.
            </p>
          ) : (
            <div className="space-y-3">
              {agents.map((agent, index) => (
                <article
                  key={agent.agent_id}
                  className="admin-agent-card rounded-xl border border-[#E3DBCD] p-4"
                  style={{ animationDelay: `${index * 100}ms` }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-[#34332F]">
                        {agent.username}
                      </p>
                      <p className="mt-1 text-xs text-[#898477]">
                        {agent.email}
                      </p>
                    </div>

                    <span className="rounded-full bg-[#F4E2DA] px-3 py-1.5 text-xs font-bold text-[#A54E35]">
                      {agent.total_tickets} tickets
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {[
                      ["Open", agent.open_tickets],
                      ["In Progress", agent.in_progress_tickets],
                      ["Resolved", agent.resolved_tickets],
                      ["Closed", agent.closed_tickets],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <p className="font-heading text-lg font-bold text-[#34332F]">
                          {value ?? 0}
                        </p>
                        <p className="text-xs text-[#898477]">{label}</p>
                      </div>
                    ))}
                  </div>

                  <div className="mt-4 flex flex-wrap gap-4 border-t border-[#E3DBCD] pt-3 text-xs text-[#898477]">
                    <span>
                      Escalations: {agent.total_escalations ?? 0}
                    </span>
                    <span>
                      Breached SLAs: {agent.breached_slas ?? 0}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </Section>

        {/* Seven-day activity */}
        <Section
          title="Seven-Day Activity"
          subtitle="Daily tickets and complaints created."
          className="mb-7"
          delay={480}
        >
          <div className="space-y-4">
            {Object.entries(trends?.complaints_created || {}).map(
              ([date, complaintCount], index) => {
                const ticketCount = trends?.tickets_created?.[date] || 0;

                return (
                  <div
                    key={date}
                    className="admin-enter"
                    style={{ animationDelay: `${index * 65}ms` }}
                  >
                    <div className="mb-2 flex flex-wrap justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#34332F]">
                        {date}
                      </span>
                      <span className="text-[#898477]">
                        {ticketCount} tickets · {complaintCount} complaints
                      </span>
                    </div>

                    <div className="flex h-3 overflow-hidden rounded-full bg-[#E8DDCA]">
                      <div
                        className="rounded-l-full bg-[#B64F32] transition-all duration-700 ease-out"
                        style={{
                          width: `${(ticketCount / maxTrend) * 100}%`,
                        }}
                      />
                      <div
                        className="bg-[#A8A58D] transition-all duration-700 ease-out"
                        style={{
                          width: `${(complaintCount / maxTrend) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                );
              }
            )}

            {Object.keys(trends?.complaints_created || {}).length === 0 && (
              <p className="py-6 text-center text-sm text-[#898477]">
                No activity data available for this period.
              </p>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-5 text-xs text-[#898477]">
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#B64F32]" />
              Tickets
            </span>

            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-full bg-[#A8A58D]" />
              Complaints
            </span>
          </div>
        </Section>

        {/* Recent tickets */}
        <Section
          title="Recent Tickets"
          subtitle="Latest tickets across the support system."
          delay={540}
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-[#F5F0E5]">
                <tr className="text-[10px] font-bold uppercase tracking-[1.3px] text-[#898477]">
                  <th className="px-3 py-4">Ticket</th>
                  <th className="px-3 py-4">Customer</th>
                  <th className="px-3 py-4">Agent</th>
                  <th className="px-3 py-4">Priority</th>
                  <th className="px-3 py-4">Status</th>
                  <th className="px-3 py-4">Details</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-[#EDE6D8]">
                {recentTickets.map((ticket) => (
                  <tr
                    key={ticket.id}
                    className="admin-table-row hover:bg-[#FAF6ED]"
                  >
                    <td className="px-3 py-4">
                      <p className="font-bold text-[#B64F32]">
                        {ticket.ticket_number}
                      </p>
                      <p className="mt-1 max-w-[220px] truncate text-xs text-[#898477]">
                        {ticket.subject}
                      </p>
                    </td>

                    <td className="px-3 py-4 text-xs text-[#625D52]">
                      {ticket.customer_username || "—"}
                    </td>

                    <td className="px-3 py-4 text-xs text-[#625D52]">
                      {ticket.assigned_agent_username || "Unassigned"}
                    </td>

                    <td className="px-3 py-4">
                      <StatusBadge value={ticket.priority} />
                    </td>

                    <td className="px-3 py-4">
                      <StatusBadge value={ticket.status} />
                    </td>

                    <td className="px-3 py-4">
                      <Link
                        to={`/tickets/${ticket.id}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-[#B64F32] transition-all duration-200 hover:gap-2 hover:text-[#963E27]"
                      >
                        View <ChevronRight size={15} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {recentTickets.length === 0 && (
              <p className="py-8 text-center text-sm text-[#898477]">
                No tickets found.
              </p>
            )}
          </div>
        </Section>

        {/* Footer */}
        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E3DBCD] pt-5 text-[11px] text-[#898477]">
          <p>TicketFlow AI · Admin Workspace</p>
          <p>System overview and support operations.</p>
        </footer>
      </main>
    </div>
  );
}
