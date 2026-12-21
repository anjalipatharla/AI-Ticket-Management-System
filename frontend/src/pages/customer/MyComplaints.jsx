
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../../utils/api";

function MyComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchComplaints = async () => {
      try {
        const [complaintsResponse, ticketsResponse] = await Promise.all([
          apiFetch("/complaints/my/"),
          apiFetch("/tickets/"),
        ]);

        if (!complaintsResponse.ok || !ticketsResponse.ok) {
          throw new Error("Unable to load complaints or tickets.");
        }

        const complaintsData = await complaintsResponse.json();
        const ticketsData = await ticketsResponse.json();

        const updatedComplaints = complaintsData.map((complaint) => {
          const relatedTicket = ticketsData.find(
            (ticket) => ticket.complaint_id === complaint.id
          );

          return {
            ...complaint,
            relatedTicket: relatedTicket || null,
          };
        });

        setComplaints(updatedComplaints);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchComplaints();
  }, []);

  const getStatusStyle = (status) => {
    const styles = {
      PENDING: "bg-[#F5EDD9] text-[#96712D]",
      CONVERTED: "bg-[#F5E5DF] text-[#A94B32]",
      RESOLVED: "bg-[#E8EBDD] text-[#687B50]",
    };

    return styles[status] || "bg-[#EAE5DC] text-[#777064]";
  };

  const pendingCount = complaints.filter(
    (complaint) => complaint.status === "PENDING"
  ).length;

  const convertedCount = complaints.filter(
    (complaint) => complaint.status === "CONVERTED"
  ).length;

  const resolvedCount = complaints.filter(
    (complaint) => complaint.status === "RESOLVED"
  ).length;

  const summaryCards = [
    {
      label: "Total complaints",
      value: complaints.length,
      description: "All submissions",
      color: "text-[#34332F]",
    },
    {
      label: "Pending",
      value: pendingCount,
      description: "Awaiting review",
      color: "text-[#96712D]",
    },
    {
      label: "Converted",
      value: convertedCount,
      description: "Turned into tickets",
      color: "text-[#B64F32]",
    },
    {
      label: "Resolved",
      value: resolvedCount,
      description: "Completed complaints",
      color: "text-[#687B50]",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F0E5] px-5 py-8 md:px-10 md:py-10">
      <style>{`
        @keyframes complaintsFadeUp {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes complaintsFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        .complaints-enter {
          animation: complaintsFadeUp 0.6s ease-out both;
        }

        .complaints-card-enter {
          opacity: 0;
          animation: complaintsFadeUp 0.55s ease-out both;
        }

        .complaints-section-enter {
          animation: complaintsFadeUp 0.7s ease-out both;
          animation-delay: 0.25s;
        }

        .complaints-row-enter {
          animation: complaintsFadeIn 0.45s ease-out both;
        }

        .complaints-card {
          transition:
            transform 0.25s ease,
            box-shadow 0.25s ease,
            border-color 0.25s ease;
        }

        .complaints-card:hover {
          transform: translateY(-4px);
          border-color: #D8C8B4;
          box-shadow: 0 10px 24px rgba(75, 60, 40, 0.07);
        }

        .complaints-button {
          transition:
            transform 0.2s ease,
            background-color 0.2s ease,
            border-color 0.2s ease,
            color 0.2s ease;
        }

        .complaints-button:hover {
          transform: translateY(-2px);
        }

        .complaints-table-row {
          transition: background-color 0.2s ease;
        }

        @media (prefers-reduced-motion: reduce) {
          .complaints-enter,
          .complaints-card-enter,
          .complaints-section-enter,
          .complaints-row-enter {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }

          .complaints-card,
          .complaints-button,
          .complaints-table-row {
            transition: none !important;
          }

          .complaints-card:hover,
          .complaints-button:hover {
            transform: none !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-7xl">

        {/* Page heading */}
        <div className="complaints-enter mb-8 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[#B64F32]">
              Your support space
            </p>

            <h1 className="font-heading text-3xl font-extrabold tracking-tight text-[#34332F] md:text-4xl">
              My Complaints
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#898477]">
              Track the complaints you've submitted and follow their progress
              with our support team.
            </p>
          </div>

          <Link
            to="/dashboard"
            className="complaints-button inline-flex w-fit items-center gap-2 rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-4 py-3 text-sm font-semibold text-[#514C43] hover:border-[#B64F32] hover:text-[#B64F32]"
          >
            ← Back to Dashboard
          </Link>
        </div>

        {/* Summary cards */}
        <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {summaryCards.map((card, index) => (
            <div
              key={card.label}
              style={{ animationDelay: `${120 + index * 100}ms` }}
              className="complaints-card complaints-card-enter rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-5"
            >
              <p className="text-xs font-medium text-[#898477]">
                {card.label}
              </p>

              <h2 className={`mt-3 text-3xl font-bold ${card.color}`}>
                {loading ? "—" : card.value}
              </h2>

              <p className="mt-1 text-xs text-[#898477]">
                {card.description}
              </p>
            </div>
          ))}
        </div>

        {/* Complaints section */}
        <div className="complaints-section-enter overflow-hidden rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6]">

          <div className="flex flex-col gap-3 border-b border-[#E3DBCD] px-6 py-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#B64F32]">
                Your submissions
              </p>

              <h2 className="mt-2 font-heading text-xl font-bold text-[#34332F]">
                Submitted Complaints
              </h2>

              <p className="mt-1 text-xs text-[#898477]">
                {loading ? "Loading..." : `${complaints.length} complaints found`}
              </p>
            </div>

            <Link
              to="/create-ticket"
              className="complaints-button inline-flex w-fit items-center gap-2 rounded-xl bg-[#B64F32] px-4 py-3 text-xs font-bold text-white hover:bg-[#963E27]"
            >
              + New Complaint
            </Link>
          </div>

          {loading && (
            <div className="px-6 py-16 text-center">
              <p className="text-sm text-[#898477]">
                Loading your complaints...
              </p>
            </div>
          )}

          {error && (
            <div className="px-6 py-16 text-center">
              <p className="text-sm text-[#B64F32]">{error}</p>
            </div>
          )}

          {!loading && !error && complaints.length === 0 && (
            <div className="complaints-enter px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F0E5] text-2xl text-[#B64F32]">
                +
              </div>

              <h3 className="mt-4 font-heading text-lg font-bold text-[#34332F]">
                No complaints yet
              </h3>

              <p className="mt-2 text-sm text-[#898477]">
                You haven't submitted any complaints yet.
              </p>

              <Link
                to="/create-ticket"
                className="complaints-button mt-5 inline-flex rounded-xl bg-[#B64F32] px-5 py-3 text-sm font-bold text-white hover:bg-[#963E27]"
              >
                Submit a Complaint
              </Link>
            </div>
          )}

          {!loading && !error && complaints.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">

                <thead className="bg-[#F5F0E5]">
                  <tr>
                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#898477]">
                      Complaint
                    </th>

                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#898477]">
                      Category
                    </th>

                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#898477]">
                      AI Priority
                    </th>

                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#898477]">
                      Status
                    </th>

                    <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-[0.14em] text-[#898477]">
                      Submitted
                    </th>

                    <th className="px-6 py-4 text-right text-[10px] font-bold uppercase tracking-[0.14em] text-[#898477]">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {complaints.map((complaint, index) => (
                    <tr
                      key={complaint.id}
                      style={{ animationDelay: `${index * 65}ms` }}
                      className="complaints-row-enter complaints-table-row border-t border-[#EAE3D8] hover:bg-[#FAF6EF]"
                    >
                      <td className="px-6 py-5">
                        <p className="text-xs font-bold text-[#B64F32]">
                          CMP-{complaint.id}
                        </p>

                        <Link
                          to={`/complaints/${complaint.id}`}
                          className="mt-1 block max-w-xs truncate text-sm font-bold text-[#34332F] transition-colors hover:text-[#B64F32]"
                        >
                          {complaint.subject}
                        </Link>

                        {complaint.relatedTicket && (
                          <p className="mt-2 text-[11px] text-[#898477]">
                            Ticket: {complaint.relatedTicket.ticket_number}
                          </p>
                        )}
                      </td>

                      <td className="px-6 py-5 text-xs font-medium text-[#514C43]">
                        {complaint.category.replaceAll("_", " ")}
                      </td>

                      <td className="px-6 py-5">
                        <span className="text-xs font-semibold text-[#514C43]">
                          {complaint.ai_suggested_priority || "—"}
                        </span>
                      </td>

                      <td className="px-6 py-5">
                        <span
                          className={`inline-flex rounded-full px-3 py-1.5 text-[10px] font-bold ${getStatusStyle(
                            complaint.status
                          )}`}
                        >
                          {complaint.status}
                        </span>
                      </td>

                      <td className="whitespace-nowrap px-6 py-5 text-xs text-[#898477]">
                        {new Date(complaint.created_at).toLocaleDateString("en-IN")}
                      </td>

                      <td className="px-6 py-5 text-right">
                        {complaint.relatedTicket ? (
                          <Link
                            to={`/tickets/${complaint.relatedTicket.id}`}
                            className="complaints-button inline-flex whitespace-nowrap rounded-xl bg-[#B64F32] px-3 py-2.5 text-xs font-bold text-white hover:bg-[#963E27]"
                          >
                            View Ticket →
                          </Link>
                        ) : (
                          <Link
                            to={`/complaints/${complaint.id}`}
                            className="complaints-button inline-flex whitespace-nowrap rounded-xl border border-[#E3DBCD] px-3 py-2.5 text-xs font-bold text-[#514C43] hover:border-[#B64F32] hover:text-[#B64F32]"
                          >
                            View Complaint →
                          </Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>

              </table>
            </div>
          )}
        </div>

        <p className="mt-7 text-center text-xs text-[#A49C8E]">
          TicketFlow · Your support, organised.
        </p>

      </div>
    </div>
  );
}

export default MyComplaints;
