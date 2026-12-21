
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { apiFetch } from "../../utils/api";

const navigation = [
  { name: "Dashboard", icon: "▦", path: "/dashboard" },
  { name: "My Tickets", icon: "▤", path: "/my-tickets" },
  { name: "My Complaints", icon: "▧", path: "/my-complaints" },
  { name: "Knowledge Base", icon: "◫", path: "/knowledge-base" },
  { name: "FAQs", icon: "?", path: "/faq" },
];

const formatDate = (date) =>
  new Date(date).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const statusStyle = (status) => {
  const value = status?.toUpperCase();

  if (value === "RESOLVED" || value === "CLOSED") {
    return "bg-[#E5EBD9] text-[#536442]";
  }

  if (value === "IN_PROGRESS") {
    return "bg-[#F5E8D5] text-[#9A6837]";
  }

  return "bg-[#F4E2DA] text-[#A54E35]";
};

const priorityStyle = (priority) => {
  const value = priority?.toUpperCase();

  if (value === "HIGH") {
    return "bg-[#F4E2DA] text-[#A54E35]";
  }

  if (value === "MEDIUM") {
    return "bg-[#F5EBD7] text-[#96713C]";
  }

  return "bg-[#E5EBD9] text-[#536442]";
};

function Dashboard() {
  const location = useLocation();

  const [profile, setProfile] = useState(null);
  const [profileError, setProfileError] = useState("");
  const [tickets, setTickets] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [ticketsError, setTicketsError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      window.location.href = "/login";
      return;
    }

    async function fetchProfile() {
      try {
        const response = await apiFetch("/accounts/profile/");

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Unable to load profile.");
        }

        setProfile(data);
      } catch (error) {
        setProfileError(error.message);
      }
    }

    async function fetchDashboardData() {
      try {
        const [ticketsResponse, analyticsResponse] = await Promise.all([
          apiFetch("/tickets/"),
          apiFetch("/analytics/dashboard/"),
        ]);

        const ticketsData = await ticketsResponse.json();
        const analyticsData = await analyticsResponse.json();

        if (!ticketsResponse.ok) {
          throw new Error(
            ticketsData.detail || "Unable to load tickets."
          );
        }

        if (!analyticsResponse.ok) {
          throw new Error(
            analyticsData.detail || "Unable to load statistics."
          );
        }

        setTickets(
          Array.isArray(ticketsData)
            ? ticketsData
            : ticketsData.results || []
        );

        setAnalytics(analyticsData);
      } catch (error) {
        setTicketsError(error.message);
      } finally {
        setLoading(false);
      }
    }

    fetchProfile();
    fetchDashboardData();
  }, []);

  const stats = [
    {
      label: "Total tickets",
      value: analytics?.total_tickets ?? 0,
      icon: "▤",
      note: "All your requests",
    },
    {
      label: "Open tickets",
      value: analytics?.open_tickets ?? 0,
      icon: "◷",
      note: "Waiting for support",
    },
    {
      label: "In progress",
      value: analytics?.in_progress_tickets ?? 0,
      icon: "↻",
      note: "Being worked on",
    },
    {
      label: "Resolved",
      value: analytics?.resolved_tickets ?? 0,
      icon: "✓",
      note: "Successfully completed",
    },
  ];

  const firstName = profile?.first_name || "Customer";
  const fullName = [profile?.first_name, profile?.last_name]
    .filter(Boolean)
    .join(" ");

  const today = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const signOut = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    window.location.href = "/login";
  };

  return (
    <div className="min-h-screen bg-[#F5F0E5] text-[#34332F]">

      <style>{`
        @keyframes customerFadeUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes customerFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes bannerReveal {
          from {
            opacity: 0;
            transform: translateY(14px) scale(0.99);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        .customer-enter {
          animation: customerFadeUp 650ms cubic-bezier(.2,.7,.2,1) both;
        }

        .customer-banner-enter {
          animation: bannerReveal 800ms cubic-bezier(.2,.7,.2,1) both;
          animation-delay: 100ms;
        }

        .customer-card-enter {
          animation: customerFadeUp 600ms cubic-bezier(.2,.7,.2,1) both;
        }

        .customer-row-enter {
          animation: customerFadeIn 450ms ease-out both;
        }

        .customer-nav-link {
          transition: background-color 200ms ease, color 200ms ease,
            transform 200ms ease;
        }

        .customer-nav-link:hover {
          transform: translateX(3px);
        }

        .customer-action {
          transition: transform 200ms ease, box-shadow 200ms ease,
            background-color 200ms ease;
        }

        .customer-action:hover {
          transform: translateY(-2px);
        }

        @media (prefers-reduced-motion: reduce) {
          .customer-enter,
          .customer-banner-enter,
          .customer-card-enter,
          .customer-row-enter {
            animation: none !important;
          }

          .customer-nav-link,
          .customer-action {
            transition: none !important;
          }
        }
      `}</style>

      {/* Mobile navigation */}
      <div className="customer-enter border-b border-[#E3DBCD] bg-[#FFFCF6] px-5 py-4 md:hidden">
        <div className="flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B64F32] text-xl font-bold text-white">
              T
            </div>
            <span className="font-heading text-lg font-extrabold">
              TicketFlow<span className="text-[#B64F32]">.</span>
            </span>
          </Link>

          <button
            onClick={signOut}
            className="text-sm font-semibold text-[#B64F32]"
          >
            Sign out ↗
          </button>
        </div>

        <nav className="mt-4 flex gap-2 overflow-x-auto pb-1">
          {navigation.map((item) => (
            <Link
              key={item.name}
              to={item.path}
              className={`customer-nav-link shrink-0 rounded-full px-4 py-2 text-xs font-semibold ${
                location.pathname === item.path
                  ? "bg-[#B64F32] text-white"
                  : "bg-[#F1EBDD] text-[#625D52]"
              }`}
            >
              {item.name}
            </Link>
          ))}
        </nav>
      </div>

      <div className="flex min-h-screen">

        {/* Desktop sidebar */}
        <aside className="customer-enter hidden w-[250px] shrink-0 flex-col border-r border-[#E3DBCD] bg-[#EDE6D8] px-5 py-7 md:flex">

          <Link to="/dashboard" className="mb-12 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#B64F32] text-xl font-bold text-white shadow-sm">
              T
            </div>

            <div>
              <h2 className="font-heading text-lg font-extrabold tracking-tight">
                TicketFlow<span className="text-[#B64F32]">.</span>
              </h2>
              <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#898477]">
                Support workspace
              </p>
            </div>
          </Link>

          <p className="mb-4 px-3 text-[10px] font-bold uppercase tracking-[2px] text-[#898477]">
            Workspace
          </p>

          <nav className="space-y-2">
            {navigation.map((item) => {
              const active = location.pathname === item.path;

              return (
                <Link
                  key={item.name}
                  to={item.path}
                  className={`customer-nav-link flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                    active
                      ? "bg-[#B64F32] text-white shadow-md shadow-[#B64F32]/15"
                      : "text-[#625D52] hover:bg-[#E2D8C7] hover:text-[#34332F]"
                  }`}
                >
                  <span className="w-5 text-center text-base">
                    {item.icon}
                  </span>
                  {item.name}
                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-[#F5D5A9]" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto rounded-2xl bg-[#34332F] p-5 text-[#FFFCF6] transition-transform duration-300 hover:-translate-y-1">
            <div className="mb-3 flex h-9 w-9 items-center justify-center rounded-xl bg-[#C9E86A] text-lg text-[#34332F]">
              ?
            </div>

            <h3 className="font-heading text-sm font-bold">
              Need a hand?
            </h3>

            <p className="mt-2 text-xs leading-5 text-[#D2CFC4]">
              Find answers or explore our help resources.
            </p>

            <Link
              to="/faq"
              className="mt-4 inline-block text-xs font-bold text-[#C9E86A] hover:underline"
            >
              Explore FAQs ↗
            </Link>
          </div>

          <button
            onClick={signOut}
            className="customer-action mt-5 flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold text-[#A54E35] hover:bg-[#F4E2DA]"
          >
            <span>↪</span>
            Sign out
          </button>
        </aside>

        {/* Main content */}
        <main className="min-w-0 flex-1 px-5 py-7 sm:px-8 lg:px-10 lg:py-9">

          {/* Header */}
          <header className="customer-enter mb-9 flex flex-wrap items-center justify-between gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[1.5px] text-[#898477]">
                {today}
              </p>

              <h1 className="mt-2 font-heading text-2xl font-extrabold tracking-tight text-[#34332F] sm:text-3xl">
                Welcome back, {firstName}.
              </h1>

              <p className="mt-2 text-sm text-[#898477]">
                Here's an overview of your support activity.
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] px-4 py-3 transition-shadow duration-300 hover:shadow-md">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#E8DDCA] font-heading font-bold text-[#B64F32]">
                {profile?.first_name?.charAt(0)?.toUpperCase() || "C"}
              </div>

              <div>
                <p className="text-sm font-bold text-[#34332F]">
                  {fullName || "Customer"}
                </p>
                <p className="text-xs text-[#898477]">
                  {profile?.role || "Customer"}
                </p>
              </div>
            </div>
          </header>

          {profileError && (
            <div className="mb-5 rounded-xl border border-[#E7C7B9] bg-[#F8E9E2] p-4 text-sm text-[#A54E35]">
              {profileError}
            </div>
          )}

          {/* Welcome banner */}
          <section className="customer-banner-enter relative mb-9 overflow-hidden rounded-[22px] bg-[#B64F32] p-6 text-white shadow-lg shadow-[#8E452E]/10 sm:p-9">

            <div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border-[35px] border-white/10 transition-transform duration-700 hover:rotate-12" />
            <div className="pointer-events-none absolute -bottom-28 right-40 h-56 w-56 rounded-full border-[25px] border-white/10" />

            <div className="relative z-10 max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[2px] text-[#F3D4C5]">
                Your support space
              </p>

              <h2 className="mt-4 font-heading text-2xl font-extrabold leading-tight sm:text-3xl">
                Every issue deserves
                <br />
                a proper solution.
              </h2>

              <p className="mt-3 max-w-md text-sm leading-6 text-[#F5DED4]">
                Have something that needs attention? Tell us what's happening.
                Our support team is ready to help.
              </p>

              <Link
                to="/create-ticket"
                className="customer-action mt-6 inline-flex items-center gap-3 rounded-xl bg-[#FFFCF6] px-5 py-3 text-sm font-bold !text-[#963E27] shadow-sm hover:bg-[#F3E8D8] hover:shadow-lg"
              >
                + Create a ticket
              </Link>
            </div>

            <div className="relative z-10 mt-7 flex items-center gap-2 text-xs font-medium text-[#F3D4C5] sm:absolute sm:bottom-8 sm:right-9 sm:mt-0">
              <span className="h-2 w-2 rounded-full bg-[#C9E86A]" />
              We're here when you need us.
            </div>
          </section>

          {/* Statistics */}
          <section className="mb-9">
            <div className="customer-enter mb-5 flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[2px] text-[#B64F32]">
                  At a glance
                </p>
                <h2 className="mt-1 font-heading text-xl font-extrabold">
                  Ticket overview
                </h2>
              </div>

              <Link
                to="/my-tickets"
                className="text-xs font-bold text-[#B64F32] transition hover:underline"
              >
                Explore all tickets ↗
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {stats.map((stat, index) => (
                <div
                  key={stat.label}
                  style={{ animationDelay: `${150 + index * 110}ms` }}
                  className="customer-card-enter rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-5 transition-all duration-300 hover:-translate-y-1 hover:border-[#D6B8A7] hover:shadow-lg hover:shadow-[#8E452E]/5"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold text-[#898477]">
                      {stat.label}
                    </p>

                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl text-lg font-bold transition-transform duration-300 group-hover:scale-105 ${
                        index === 0
                          ? "bg-[#F0E5D6] text-[#B64F32]"
                          : index === 1
                          ? "bg-[#F4E2DA] text-[#A54E35]"
                          : index === 2
                          ? "bg-[#F5EBD7] text-[#96713C]"
                          : "bg-[#E5EBD9] text-[#536442]"
                      }`}
                    >
                      {stat.icon}
                    </span>
                  </div>

                  <p className="mt-5 font-heading text-3xl font-extrabold tracking-tight text-[#34332F]">
                    {loading ? "—" : stat.value}
                  </p>

                  <p className="mt-2 text-xs text-[#898477]">
                    {stat.note}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Ticket errors */}
          {ticketsError && (
            <div className="mb-5 rounded-xl border border-[#E7C7B9] bg-[#F8E9E2] p-4 text-sm text-[#A54E35]">
              {ticketsError}
            </div>
          )}

          {/* Recent tickets */}
          <section className="customer-enter overflow-hidden rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6]">

            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3DBCD] px-5 py-5 sm:px-7">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[2px] text-[#B64F32]">
                  Your activity
                </p>

                <h2 className="mt-1 font-heading text-lg font-extrabold">
                  Recent tickets
                </h2>

                <p className="mt-1 text-xs text-[#898477]">
                  Keep track of your latest support requests.
                </p>
              </div>

              <Link
                to="/my-tickets"
                className="customer-action rounded-lg border border-[#E3DBCD] px-4 py-2 text-xs font-bold text-[#B64F32] hover:bg-[#F5F0E5]"
              >
                View all ↗
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead className="bg-[#F5F0E5]">
                  <tr className="text-[10px] font-bold uppercase tracking-[1.5px] text-[#898477]">
                    <th className="px-6 py-4">Ticket details</th>
                    <th className="px-5 py-4">Category</th>
                    <th className="px-5 py-4">Priority</th>
                    <th className="px-5 py-4">Status</th>
                    <th className="px-5 py-4">Created</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-[#EDE6D8]">
                  {loading && (
                    <tr>
                      <td
                        colSpan="5"
                        className="px-6 py-12 text-center text-sm text-[#898477]"
                      >
                        Loading your tickets...
                      </td>
                    </tr>
                  )}

                  {!loading && !ticketsError && tickets.length === 0 && (
                    <tr>
                      <td colSpan="5" className="px-6 py-12 text-center">
                        <p className="font-heading font-bold text-[#34332F]">
                          No tickets yet
                        </p>
                        <p className="mt-2 text-xs text-[#898477]">
                          Your support requests will appear here.
                        </p>
                        <Link
                          to="/create-ticket"
                          className="mt-4 inline-block text-xs font-bold text-[#B64F32] hover:underline"
                        >
                          Create your first ticket ↗
                        </Link>
                      </td>
                    </tr>
                  )}

                  {!loading &&
                    tickets.slice(0, 5).map((ticket, index) => (
                      <tr
                        key={ticket.id}
                        style={{ animationDelay: `${index * 80}ms` }}
                        className="customer-row-enter transition-colors duration-200 hover:bg-[#FAF6ED]"
                      >
                        <td className="px-6 py-5">
                          <Link
                            to={`/tickets/${ticket.id}`}
                            className="text-sm font-bold text-[#B64F32] hover:underline"
                          >
                            {ticket.ticket_number}
                          </Link>

                          <p className="mt-1 max-w-[220px] truncate text-xs text-[#898477]">
                            {ticket.subject}
                          </p>
                        </td>

                        <td className="px-5 py-5 text-xs font-medium text-[#625D52]">
                          {(ticket.category || "OTHER").replaceAll("_", " ")}
                        </td>

                        <td className="px-5 py-5">
                          <span
                            className={`rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide ${priorityStyle(ticket.priority)}`}
                          >
                            {ticket.priority || "N/A"}
                          </span>
                        </td>

                        <td className="px-5 py-5">
                          <span
                            className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${statusStyle(ticket.status)}`}
                          >
                            {(ticket.status || "UNKNOWN").replaceAll("_", " ")}
                          </span>
                        </td>

                        <td className="px-5 py-5 text-xs text-[#898477]">
                          {ticket.created_at
                            ? formatDate(ticket.created_at)
                            : "—"}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Footer */}
          <footer className="customer-enter mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-[#E3DBCD] pt-5 text-[11px] text-[#898477]">
            <p>TicketFlow AI · Customer Support</p>
            <p>Making support simpler, one ticket at a time.</p>
          </footer>
        </main>
      </div>
    </div>
  );
}

export default Dashboard;
