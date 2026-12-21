
import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../../utils/api";

function getStatusStyle(status) {
  const styles = {
    OPEN: "bg-[#F5E5DF] text-[#A94B32]",
    IN_PROGRESS: "bg-[#F5EDD9] text-[#96712D]",
    RESOLVED: "bg-[#E8EBDD] text-[#687B50]",
    CLOSED: "bg-[#EAE5DC] text-[#777064]",
  };

  return styles[status] || "bg-[#EAE5DC] text-[#777064]";
}

function getPriorityStyle(priority) {
  const styles = {
    HIGH: "bg-[#F5E5DF] text-[#A94B32]",
    MEDIUM: "bg-[#F5EDD9] text-[#96712D]",
    LOW: "bg-[#E8EBDD] text-[#687B50]",
  };

  return styles[priority] || "bg-[#EAE5DC] text-[#777064]";
}

function MyTickets() {
  const [tickets, setTickets] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const response = await apiFetch("/tickets/");

        if (!response.ok) {
          throw new Error("Unable to fetch tickets.");
        }

        const data = await response.json();
        setTickets(data);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchTickets();
  }, []);

  const filteredTickets = tickets.filter((ticket) => {
    const matchesSearch =
      ticket.ticket_number.toLowerCase().includes(search.toLowerCase()) ||
      ticket.subject.toLowerCase().includes(search.toLowerCase());

    const matchesStatus =
      statusFilter === "ALL" || ticket.status === statusFilter;

    return matchesSearch && matchesStatus;
  });

  const openCount = tickets.filter((t) => t.status === "OPEN").length;
  const progressCount = tickets.filter(
    (t) => t.status === "IN_PROGRESS"
  ).length;
  const resolvedCount = tickets.filter(
    (t) => t.status === "RESOLVED" || t.status === "CLOSED"
  ).length;

  const summaryCards = [
    {
      label: "Total tickets",
      value: tickets.length,
      note: "All your requests",
      color: "text-[#34332F]",
      icon: "▤",
      iconBg: "bg-[#F0E5D6] text-[#B64F32]",
    },
    {
      label: "Open tickets",
      value: openCount,
      note: "Waiting for support",
      color: "text-[#B64F32]",
      icon: "◷",
      iconBg: "bg-[#F4E2DA] text-[#A54E35]",
    },
    {
      label: "In progress",
      value: progressCount,
      note: "Being worked on",
      color: "text-[#96712D]",
      icon: "↻",
      iconBg: "bg-[#F5EBD7] text-[#96712D]",
    },
    {
      label: "Completed",
      value: resolvedCount,
      note: "Resolved or closed",
      color: "text-[#687B50]",
      icon: "✓",
      iconBg: "bg-[#E5EBD9] text-[#536442]",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F0E5] px-5 py-8 text-[#34332F] md:px-10 md:py-10">

      <style>{`
        @keyframes ticketsFadeUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes ticketsFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .tickets-enter {
          animation: ticketsFadeUp 600ms cubic-bezier(.2,.7,.2,1) both;
        }

        .tickets-row-enter {
          animation: ticketsFadeIn 400ms ease-out both;
        }

        .tickets-card {
          transition: transform 250ms ease, box-shadow 250ms ease,
            border-color 250ms ease;
        }

        .tickets-card:hover {
          transform: translateY(-4px);
          border-color: #D6B8A7;
          box-shadow: 0 10px 25px rgba(82, 62, 42, 0.06);
        }

        .tickets-button {
          transition: transform 200ms ease, background-color 200ms ease,
            border-color 200ms ease;
        }

        .tickets-button:hover {
          transform: translateY(-2px);
        }

        @media (prefers-reduced-motion: reduce) {
          .tickets-enter,
          .tickets-row-enter {
            animation: none !important;
          }

          .tickets-card,
          .tickets-button {
            transition: none !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-7xl">

        {/* Page heading */}
        <div className="tickets-enter mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em] text-[#B64F32]">
              Your support space
            </p>

            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#34332F] md:text-4xl">
              My Tickets
            </h1>

            <p className="mt-2 text-sm text-[#898477]">
              Keep track of all your support requests in one place.
            </p>
          </div>

          <Link
            to="/dashboard"
            className="tickets-button inline-flex w-fit items-center gap-2 rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-4 py-3 text-sm font-semibold text-[#514C43] hover:border-[#B64F32] hover:text-[#B64F32]"
          >
            <span>←</span>
            Back to Dashboard
          </Link>
        </div>

        {/* Summary cards */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {summaryCards.map((card, index) => (
            <div
              key={card.label}
              style={{ animationDelay: `${120 + index * 100}ms` }}
              className="tickets-enter tickets-card rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-[#898477]">
                  {card.label}
                </p>

                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg font-bold ${card.iconBg}`}>
                  {card.icon}
                </span>
              </div>

              <h2 className={`mt-4 font-heading text-3xl font-extrabold ${card.color}`}>
                {loading ? "—" : card.value}
              </h2>

              <p className="mt-1 text-xs text-[#898477]">
                {card.note}
              </p>
            </div>
          ))}
        </div>

        {/* Search and filters */}
        <div
          className="tickets-enter mb-5 rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-5"
          style={{ animationDelay: "450ms" }}
        >
          <div className="mb-4">
            <h2 className="font-heading text-lg font-bold text-[#34332F]">
              All support requests
            </h2>
            <p className="mt-1 text-xs text-[#898477]">
              Search and filter your tickets.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#898477]">
                ⌕
              </span>

              <input
                type="text"
                placeholder="Search ticket number or subject..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-[#E3DBCD] bg-[#F9F5ED] py-3 pl-10 pr-4 text-sm text-[#34332F] outline-none transition placeholder:text-[#A49C8E] focus:border-[#B64F32] focus:ring-2 focus:ring-[#B64F32]/10"
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-[#E3DBCD] bg-[#F9F5ED] px-4 py-3 text-sm text-[#514C43] outline-none transition focus:border-[#B64F32] focus:ring-2 focus:ring-[#B64F32]/10"
            >
              <option value="ALL">All Statuses</option>
              <option value="OPEN">Open</option>
              <option value="IN_PROGRESS">In Progress</option>
              <option value="RESOLVED">Resolved</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>

          <p className="mt-4 text-xs text-[#898477]">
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
        </div>

        {/* Tickets table */}
        <div
          className="tickets-enter overflow-hidden rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6]"
          style={{ animationDelay: "550ms" }}
        >

          <div className="flex items-center justify-between border-b border-[#E3DBCD] px-5 py-5">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B64F32]">
                Your activity
              </p>
              <h2 className="mt-1 font-heading text-lg font-bold text-[#34332F]">
                Ticket history
              </h2>
            </div>

            <span className="rounded-full bg-[#F0E8DA] px-3 py-1.5 text-xs font-semibold text-[#716858]">
              {filteredTickets.length} tickets
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left">
              <thead className="bg-[#F5F0E5]">
                <tr>
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#898477]">
                    Ticket details
                  </th>
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#898477]">
                    Category
                  </th>
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#898477]">
                    Priority
                  </th>
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#898477]">
                    Status
                  </th>
                  <th className="px-5 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#898477]">
                    Created
                  </th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="5" className="px-5 py-14 text-center text-sm text-[#898477]">
                      Loading your tickets...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan="5" className="px-5 py-14 text-center text-sm text-[#B64F32]">
                      {error}
                    </td>
                  </tr>
                ) : filteredTickets.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-5 py-14 text-center">
                      <p className="font-semibold text-[#34332F]">
                        No tickets found
                      </p>
                      <p className="mt-1 text-xs text-[#898477]">
                        Try changing your search or status filter.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredTickets.map((ticket, index) => (
                    <tr
                      key={ticket.id}
                      style={{ animationDelay: `${index * 65}ms` }}
                      className="tickets-row-enter border-t border-[#EAE3D8] transition-colors duration-200 hover:bg-[#FAF6EF]"
                    >
                      <td className="px-5 py-5">
                        <Link
                          to={`/tickets/${ticket.id}`}
                          className="text-sm font-bold text-[#B64F32] transition hover:text-[#963E27] hover:underline"
                        >
                          {ticket.ticket_number}
                        </Link>
                        <p className="mt-1 max-w-xs truncate text-xs text-[#898477]">
                          {ticket.subject}
                        </p>
                      </td>

                      <td className="px-5 py-5 text-sm text-[#514C43]">
                        {ticket.category.replaceAll("_", " ")}
                      </td>

                      <td className="px-5 py-5">
                        <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${getPriorityStyle(ticket.priority)}`}>
                          {ticket.priority}
                        </span>
                      </td>

                      <td className="px-5 py-5">
                        <span className={`rounded-full px-3 py-1.5 text-[10px] font-bold ${getStatusStyle(ticket.status)}`}>
                          {ticket.status.replaceAll("_", " ")}
                        </span>
                      </td>

                      <td className="px-5 py-5 text-xs text-[#898477]">
                        {new Date(ticket.created_at).toLocaleDateString("en-IN")}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-[#A49C8E]">
          TicketFlow · Your support, organised.
        </p>

      </div>
    </div>
  );
}

export default MyTickets;
