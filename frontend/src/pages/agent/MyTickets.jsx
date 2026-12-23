
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../../utils/api";
import {
  ArrowLeft,
  RefreshCw,
  Search,
  Ticket,
  Clock3,
  CheckCircle2,
  CircleDot,
  AlertCircle,
  UserRound,
  LogOut,
  LayoutDashboard,
  Inbox,
  Filter,
  X,
  ArrowUpRight,
  LoaderCircle,
  FileText,
} from "lucide-react";

function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [profile, setProfile] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // API helper with automatic JWT refresh
  const fetchAPI = async (endpoint) => {
    const response = await apiFetch(endpoint);

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.detail ||
        data.message ||
        `Request failed (${response.status})`
      );
    }

    return data;
  };

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [ticketData, profileData] = await Promise.all([
        fetchAPI("/tickets/"),
        fetchAPI("/accounts/profile/"),
      ]);

      setTickets(
        Array.isArray(ticketData)
          ? ticketData
          : ticketData.results || []
      );

      setProfile(profileData);
    } catch (err) {
      setError(err.message || "Unable to load tickets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => loadTickets());
  }, [loadTickets]);

  const filteredTickets = useMemo(() => {
    return tickets.filter((ticket) => {
      const searchText = search.trim().toLowerCase();

      const matchesSearch =
        (ticket.ticket_number || "").toLowerCase().includes(searchText) ||
        (ticket.subject || "").toLowerCase().includes(searchText) ||
        (ticket.customer_username || "").toLowerCase().includes(searchText);

      const matchesStatus =
        statusFilter === "ALL" || ticket.status === statusFilter;

      const matchesPriority =
        priorityFilter === "ALL" || ticket.priority === priorityFilter;

      const matchesCategory =
        categoryFilter === "ALL" || ticket.category === categoryFilter;

      return (
        matchesSearch &&
        matchesStatus &&
        matchesPriority &&
        matchesCategory
      );
    });
  }, [tickets, search, statusFilter, priorityFilter, categoryFilter]);

  const signOut = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    localStorage.removeItem("user_role");
    localStorage.removeItem("user_profile");
    window.location.href = "/login";
  };

  const clearFilters = () => {
    setSearch("");
    setStatusFilter("ALL");
    setPriorityFilter("ALL");
    setCategoryFilter("ALL");
  };

  const hasActiveFilters =
    search !== "" ||
    statusFilter !== "ALL" ||
    priorityFilter !== "ALL" ||
    categoryFilter !== "ALL";

  const getPriorityStyle = (priority) => {
    switch (priority) {
      case "HIGH":
        return "border-[#F2C9BE] bg-[#FCE8E3] text-[#A33D29]";
      case "MEDIUM":
        return "border-[#EEDCB7] bg-[#F9EED8] text-[#94651C]";
      case "LOW":
        return "border-[#D4E1CB] bg-[#E8EFE3] text-[#58734E]";
      default:
        return "border-[#E3DBCD] bg-[#F0EDE6] text-[#6D685E]";
    }
  };

  const getStatusStyle = (status) => {
    switch (status) {
      case "OPEN":
        return "border-[#D6DCE8] bg-[#EDF0F7] text-[#53678F]";
      case "IN_PROGRESS":
        return "border-[#E6D9E9] bg-[#F3EAF5] text-[#815A88]";
      case "RESOLVED":
        return "border-[#D4E1CB] bg-[#E8EFE3] text-[#58734E]";
      case "CLOSED":
        return "border-[#E3DBCD] bg-[#F0EDE6] text-[#6D685E]";
      default:
        return "border-[#E3DBCD] bg-[#F0EDE6] text-[#6D685E]";
    }
  };

  const formatLabel = (value) => {
    if (!value) return "—";
    return value.replaceAll("_", " ");
  };

  const stats = [
    {
      label: "Total Tickets",
      value: tickets.length,
      icon: Ticket,
      iconStyle: "bg-[#F8E9DE] text-[#B64F32]",
    },
    {
      label: "Open",
      value: tickets.filter((t) => t.status === "OPEN").length,
      icon: CircleDot,
      iconStyle: "bg-[#EDF0F7] text-[#53678F]",
    },
    {
      label: "In Progress",
      value: tickets.filter((t) => t.status === "IN_PROGRESS").length,
      icon: Clock3,
      iconStyle: "bg-[#F3EAF5] text-[#815A88]",
    },
    {
      label: "Resolved / Closed",
      value: tickets.filter(
        (t) => t.status === "RESOLVED" || t.status === "CLOSED"
      ).length,
      icon: CheckCircle2,
      iconStyle: "bg-[#E8EFE3] text-[#58734E]",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F0E5] lg:flex">

      {/* Sidebar */}
      <aside className="flex w-full flex-col border-b border-[#E3DBCD] bg-[#FFFCF6] lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="border-b border-[#EAE3D7] p-5 sm:p-6">
          <Link to="/agent-dashboard" className="block">
            <h1 className="text-xl font-extrabold tracking-tight text-[#34332F]">
              TicketFlow <span className="text-[#B64F32]">AI</span>
            </h1>
            <p className="mt-1 text-xs font-medium tracking-wide text-[#898477]">
              AGENT WORKSPACE
            </p>
          </Link>
        </div>

        <nav className="flex gap-2 overflow-x-auto p-3 lg:flex-1 lg:flex-col lg:gap-2 lg:overflow-visible lg:p-4">
          <Link
            to="/agent-dashboard"
            className="flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#6D685E] transition hover:bg-[#F5F0E5] hover:text-[#963E27]"
          >
            <LayoutDashboard size={18} />
            Dashboard
          </Link>

          <Link
            to="/agent/pending-complaints"
            className="flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-[#6D685E] transition hover:bg-[#F5F0E5] hover:text-[#963E27]"
          >
            <Inbox size={18} />
            Pending Complaints
          </Link>

          <Link
            to="/agent/my-tickets"
            className="flex shrink-0 items-center gap-3 rounded-xl bg-[#F8E9DE] px-4 py-3 text-sm font-bold text-[#963E27]"
          >
            <Ticket size={18} />
            My Assigned Tickets
          </Link>
        </nav>

        <div className="hidden border-t border-[#EAE3D7] p-4 lg:block">
          <div className="flex items-center gap-3 rounded-xl bg-[#F5F0E5] p-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E8DDCA] text-[#963E27]">
              <UserRound size={19} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#34332F]">
                {profile?.username || "Agent"}
              </p>
              <p className="mt-0.5 text-[11px] font-semibold tracking-wide text-[#898477]">
                {profile?.role || "AGENT"}
              </p>
            </div>
          </div>

          <button
            onClick={signOut}
            className="mt-3 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-[#898477] transition hover:bg-[#FCEEEA] hover:text-[#A33D29]"
          >
            <LogOut size={17} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-9 lg:py-8">
        <div className="mx-auto max-w-7xl">

          {/* Heading */}
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <Link
                to="/agent-dashboard"
                className="mb-5 inline-flex items-center gap-2 text-sm font-semibold text-[#963E27] transition hover:text-[#B64F32]"
              >
                <ArrowLeft size={16} />
                Back to Agent Dashboard
              </Link>

              <div className="mb-3">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#E7CFC0] bg-[#F8E9DE] px-3 py-1.5 text-[11px] font-bold tracking-wide text-[#963E27]">
                  <Ticket size={14} />
                  AGENT WORKSPACE
                </span>
              </div>

              <h2 className="text-3xl font-bold tracking-tight text-[#34332F] sm:text-4xl">
                My Assigned Tickets
              </h2>

              <p className="mt-2 text-sm leading-6 text-[#898477]">
                View, organize, and track the support tickets assigned to you.
              </p>
            </div>

            <button
              onClick={loadTickets}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-4 py-3 text-sm font-semibold text-[#514D44] shadow-sm transition hover:border-[#D18B6B] hover:bg-white disabled:opacity-50 sm:self-auto"
            >
              <RefreshCw
                size={16}
                className={loading ? "animate-spin" : ""}
              />
              {loading ? "Refreshing..." : "Refresh"}
            </button>
          </div>

          {/* Statistics */}
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon;

              return (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-5 shadow-sm"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-[#898477]">
                        {stat.label}
                      </p>
                      <p className="mt-3 text-3xl font-bold text-[#34332F]">
                        {stat.value}
                      </p>
                    </div>

                    <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.iconStyle}`}>
                      <Icon size={22} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Filters */}
          <section className="mt-7 rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Filter size={18} className="text-[#B64F32]" />
                  <h3 className="font-bold text-[#34332F]">
                    Search and Filter Tickets
                  </h3>
                </div>
                <p className="mt-1 text-xs text-[#898477]">
                  Narrow down your assigned ticket list.
                </p>
              </div>

              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B64F32] hover:underline"
                >
                  <X size={14} />
                  Clear Filters
                </button>
              )}
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="relative">
                <Search
                  size={17}
                  className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#A29A8A]"
                />
                <input
                  type="text"
                  placeholder="Search ticket, subject, customer..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] py-3 pl-10 pr-3 text-sm text-[#34332F] outline-none transition placeholder:text-[#A29A8A] focus:border-[#C98263] focus:ring-2 focus:ring-[#D18B6B]/20"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-3.5 py-3 text-sm text-[#514D44] outline-none focus:border-[#C98263] focus:ring-2 focus:ring-[#D18B6B]/20"
              >
                <option value="ALL">All Statuses</option>
                <option value="OPEN">Open</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="CLOSED">Closed</option>
              </select>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-3.5 py-3 text-sm text-[#514D44] outline-none focus:border-[#C98263] focus:ring-2 focus:ring-[#D18B6B]/20"
              >
                <option value="ALL">All Priorities</option>
                <option value="HIGH">High</option>
                <option value="MEDIUM">Medium</option>
                <option value="LOW">Low</option>
              </select>

              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-3.5 py-3 text-sm text-[#514D44] outline-none focus:border-[#C98263] focus:ring-2 focus:ring-[#D18B6B]/20"
              >
                <option value="ALL">All Categories</option>
                <option value="BILLING">Billing</option>
                <option value="TECHNICAL">Technical</option>
                <option value="ACCOUNT">Account</option>
                <option value="OTHER">Other</option>
              </select>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#EAE3D7] pt-4">
              <p className="text-xs text-[#898477]">
                Showing{" "}
                <span className="font-bold text-[#34332F]">
                  {filteredTickets.length}
                </span>{" "}
                of{" "}
                <span className="font-bold text-[#34332F]">
                  {tickets.length}
                </span>{" "}
                tickets
              </p>

              {hasActiveFilters && (
                <button
                  onClick={clearFilters}
                  className="text-xs font-semibold text-[#B64F32] hover:underline"
                >
                  Reset all filters
                </button>
              )}
            </div>
          </section>

          {/* Tickets Table */}
          <section className="mt-7 overflow-hidden rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAE3D7] p-5 sm:px-6">
              <div>
                <h3 className="font-bold text-[#34332F]">
                  Assigned Tickets
                </h3>
                <p className="mt-1 text-xs text-[#898477]">
                  Tickets currently assigned to your account.
                </p>
              </div>

              <span className="rounded-full border border-[#E3DBCD] bg-[#F5F0E5] px-3 py-1.5 text-xs font-semibold text-[#6D685E]">
                {filteredTickets.length} results
              </span>
            </div>

            {loading ? (
              <div className="p-14 text-center">
                <LoaderCircle
                  size={29}
                  className="mx-auto animate-spin text-[#B64F32]"
                />
                <p className="mt-4 text-sm text-[#898477]">
                  Loading assigned tickets...
                </p>
              </div>
            ) : error ? (
              <div className="p-10 text-center">
                <AlertCircle
                  size={30}
                  className="mx-auto text-[#B64F32]"
                />
                <p className="mt-3 text-sm font-medium text-[#A33D29]">
                  {error}
                </p>
                <button
                  onClick={loadTickets}
                  className="mt-4 text-sm font-semibold text-[#B64F32] hover:underline"
                >
                  Try Again
                </button>
              </div>
            ) : filteredTickets.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F0E5] text-[#A29A8A]">
                  <FileText size={27} />
                </div>

                <h3 className="mt-4 font-bold text-[#34332F]">
                  No tickets found
                </h3>

                <p className="mt-2 text-sm text-[#898477]">
                  {hasActiveFilters
                    ? "No tickets match your current search or filters."
                    : "There are no tickets assigned to you yet."}
                </p>

                {hasActiveFilters && (
                  <button
                    onClick={clearFilters}
                    className="mt-4 text-sm font-semibold text-[#B64F32] hover:underline"
                  >
                    Clear all filters
                  </button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[950px] text-left text-sm">
                  <thead className="bg-[#F5F0E5] text-[11px] uppercase tracking-wider text-[#898477]">
                    <tr>
                      <th className="px-5 py-4 font-bold">Ticket</th>
                      <th className="px-5 py-4 font-bold">Subject</th>
                      <th className="px-5 py-4 font-bold">Customer</th>
                      <th className="px-5 py-4 font-bold">Category</th>
                      <th className="px-5 py-4 font-bold">Priority</th>
                      <th className="px-5 py-4 font-bold">Status</th>
                      <th className="px-5 py-4 font-bold">Action</th>
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-[#EAE3D7]">
                    {filteredTickets.map((ticket) => (
                      <tr
                        key={ticket.id}
                        className="transition hover:bg-[#FAF6EE]"
                      >
                        <td className="whitespace-nowrap px-5 py-4">
                          <span className="font-bold text-[#B64F32]">
                            {ticket.ticket_number || `#${ticket.id}`}
                          </span>
                        </td>

                        <td className="max-w-[240px] px-5 py-4">
                          <p className="truncate font-semibold text-[#34332F]">
                            {ticket.subject || "Untitled ticket"}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-[#6D685E]">
                          <span className="inline-flex items-center gap-2">
                            <UserRound size={15} className="text-[#A29A8A]" />
                            {ticket.customer_username || "—"}
                          </span>
                        </td>

                        <td className="px-5 py-4 text-xs font-medium text-[#6D685E]">
                          {formatLabel(ticket.category)}
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${getPriorityStyle(ticket.priority)}`}
                          >
                            {ticket.priority || "—"}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <span
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${getStatusStyle(ticket.status)}`}
                          >
                            {formatLabel(ticket.status)}
                          </span>
                        </td>

                        <td className="whitespace-nowrap px-5 py-4">
                          <Link
                            to={`/tickets/${ticket.id}`}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E7CFC0] bg-[#F8E9DE] px-3 py-2 text-xs font-bold text-[#963E27] transition hover:bg-[#F1DDCF]"
                          >
                            View Details
                            <ArrowUpRight size={14} />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Footer */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 pb-5 text-xs text-[#A29A8A]">
            <span>
              Agent: {profile?.username || "Agent"}
            </span>
            <span>TicketFlow AI · Agent Workspace</span>
          </div>

          {/* Mobile sign out */}
          <button
            onClick={signOut}
            className="mb-5 flex items-center gap-2 text-sm font-semibold text-[#A33D29] lg:hidden"
          >
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </main>
    </div>
  );
}

export default MyTickets;
