
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { apiFetch } from "../../utils/api";

function ComplaintDetails() {
  const { complaintId } = useParams();

  const [complaint, setComplaint] = useState(null);
  const [userRole, setUserRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchComplaint = async () => {
      try {
        const [profileResponse, complaintResponse, ticketsResponse] =
          await Promise.all([
            apiFetch("/accounts/profile/"),
            apiFetch(`/complaints/${complaintId}/`),
            apiFetch("/tickets/"),
          ]);

        if (!profileResponse.ok) {
          throw new Error("Unable to fetch user profile.");
        }

        if (!complaintResponse.ok) {
          throw new Error("Unable to fetch complaint details.");
        }

        if (!ticketsResponse.ok) {
          throw new Error("Unable to fetch related tickets.");
        }

        const profileData = await profileResponse.json();
        const complaintData = await complaintResponse.json();
        const ticketsResponseData = await ticketsResponse.json();

        const ticketsData = Array.isArray(ticketsResponseData)
          ? ticketsResponseData
          : ticketsResponseData.results || [];

        const relatedTicket = ticketsData.find(
          (ticket) =>
            String(ticket.complaint_id) === String(complaintData.id)
        );

        if (!isMounted) return;

        setUserRole(profileData.role);

        setComplaint({
          ...complaintData,
          relatedTicket: relatedTicket || null,
        });
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchComplaint();

    return () => {
      isMounted = false;
    };
  }, [complaintId]);

  const getStatusStyle = (status) => {
    const styles = {
      PENDING: "bg-[#F5EDD9] text-[#96712D]",
      CONVERTED: "bg-[#F5E5DF] text-[#A94B32]",
      RESOLVED: "bg-[#E8EBDD] text-[#687B50]",
    };

    return styles[status] || "bg-[#EAE5DC] text-[#777064]";
  };

  const getPriorityStyle = (priority) => {
    const styles = {
      HIGH: "bg-[#F5E5DF] text-[#A94B32]",
      MEDIUM: "bg-[#F5EDD9] text-[#96712D]",
      LOW: "bg-[#E8EBDD] text-[#687B50]",
    };

    return styles[priority?.toUpperCase()] || "bg-[#EAE5DC] text-[#777064]";
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F0E5] px-5">
        <div className="rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] px-10 py-9 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[#E3DBCD] border-t-[#B64F32]" />
          <p className="mt-4 text-sm font-medium text-[#898477]">
            Loading complaint details...
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F0E5] px-5">
        <div className="w-full max-w-md rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#F5E5DF] text-xl font-bold text-[#B64F32]">
            !
          </div>

          <h2 className="mt-4 font-heading text-lg font-bold text-[#34332F]">
            Unable to load complaint
          </h2>

          <p className="mt-2 text-sm text-[#898477]">{error}</p>

          <Link
            to="/my-complaints"
            className="mt-6 inline-flex rounded-xl bg-[#B64F32] px-5 py-3 text-sm font-bold !text-white transition hover:bg-[#963E27]"
          >
            Back to My Complaints
          </Link>
        </div>
      </div>
    );
  }

  const backLink =
    userRole === "AGENT"
      ? "/agent/my-tickets"
      : userRole === "CUSTOMER"
        ? "/my-complaints"
        : "/";

  const backLabel =
    userRole === "AGENT"
      ? "Back to My Assigned Tickets"
      : "Back to My Complaints";

  return (
    <div className="min-h-screen bg-[#F5F0E5] px-5 py-8 md:px-10 md:py-10">
      <div className="mx-auto max-w-5xl">

        {/* Back navigation */}
        <Link
          to={backLink}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#898477] transition hover:text-[#B64F32]"
        >
          ← {backLabel}
        </Link>

        {/* Complaint header */}
        <div className="mt-7 overflow-hidden rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6]">

          <div className="bg-[#B64F32] px-7 py-7 text-white md:px-9">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
                  Complaint details
                </p>

                <h1 className="mt-2 font-heading text-3xl font-extrabold">
                  CMP-{complaint.id}
                </h1>

                <p className="mt-2 text-sm text-white/80">
                  Submitted on{" "}
                  {new Date(complaint.created_at).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </div>

              <span
                className={`inline-flex rounded-full px-4 py-2 text-xs font-bold ${getStatusStyle(
                  complaint.status
                )}`}
              >
                {complaint.status}
              </span>
            </div>
          </div>

          <div className="p-7 md:p-9">

            {/* Subject */}
            <div className="border-b border-[#EAE3D8] pb-7">
              <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#B64F32]">
                Complaint subject
              </p>

              <h2 className="mt-3 font-heading text-xl font-extrabold leading-snug text-[#34332F] md:text-2xl">
                {complaint.subject}
              </h2>
            </div>

            {/* Information grid */}
            <div className="grid gap-5 border-b border-[#EAE3D8] py-7 sm:grid-cols-2 lg:grid-cols-4">

              <div className="rounded-xl bg-[#F5F0E5] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#898477]">
                  Category
                </p>
                <p className="mt-2 text-sm font-bold text-[#34332F]">
                  {(complaint.category || "—").replaceAll("_", " ")}
                </p>
              </div>

              <div className="rounded-xl bg-[#F5F0E5] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#898477]">
                  AI Suggested Priority
                </p>
                <div className="mt-2">
                  <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${getPriorityStyle(
                      complaint.ai_suggested_priority
                    )}`}
                  >
                    {complaint.ai_suggested_priority || "—"}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-[#F5F0E5] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#898477]">
                  AI Sentiment
                </p>
                <p className="mt-2 text-sm font-bold text-[#34332F]">
                  {complaint.ai_sentiment || "—"}
                </p>
              </div>

              <div className="rounded-xl bg-[#F5F0E5] p-4">
                <p className="text-[10px] font-bold uppercase tracking-wide text-[#898477]">
                  Submitted On
                </p>
                <p className="mt-2 text-sm font-bold text-[#34332F]">
                  {new Date(complaint.created_at).toLocaleDateString("en-IN")}
                </p>
              </div>

            </div>

            {/* Description */}
            <div className="py-7">
              <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#B64F32]">
                Your submission
              </p>

              <h3 className="mt-2 font-heading text-lg font-bold text-[#34332F]">
                Complaint Description
              </h3>

              <p className="mt-4 whitespace-pre-wrap text-sm leading-7 text-[#625D52]">
                {complaint.description}
              </p>
            </div>

            {/* AI Summary */}
            {complaint.ai_summary && (
              <div className="rounded-2xl border border-[#E3DBCD] bg-[#F5F0E5] p-5 md:p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#B64F32] text-sm font-bold text-white">
                    AI
                  </div>

                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#B64F32]">
                      Intelligent assistance
                    </p>
                    <h3 className="mt-1 font-heading text-base font-bold text-[#34332F]">
                      AI Summary
                    </h3>
                  </div>
                </div>

                <p className="mt-4 text-sm leading-7 text-[#625D52]">
                  {complaint.ai_summary}
                </p>
              </div>
            )}

            {/* Related ticket */}
            {complaint.relatedTicket && (
              <div className="mt-7 overflow-hidden rounded-2xl border border-[#E3DBCD]">

                <div className="bg-[#EDE6D8] px-5 py-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#B64F32]">
                    Linked support request
                  </p>

                  <h3 className="mt-1 font-heading text-base font-bold text-[#34332F]">
                    Related Support Ticket
                  </h3>
                </div>

                <div className="flex flex-col gap-5 bg-[#FFFCF6] p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-lg font-extrabold text-[#B64F32]">
                      {complaint.relatedTicket.ticket_number}
                    </p>

                    <p className="mt-1 text-sm font-semibold text-[#34332F]">
                      {complaint.relatedTicket.subject}
                    </p>

                    <p className="mt-2 text-xs text-[#898477]">
                      View the ticket to follow its conversation and updates.
                    </p>
                  </div>

                  <Link
                    to={`/tickets/${complaint.relatedTicket.id}`}
                    className="inline-flex w-fit items-center justify-center gap-2 rounded-xl bg-[#B64F32] px-5 py-3 text-sm font-bold !text-white transition hover:bg-[#963E27]"
                  >
                    View Ticket →
                  </Link>
                </div>
              </div>
            )}

            {!complaint.relatedTicket && (
              <div className="mt-7 rounded-xl border border-[#E3DBCD] bg-[#F5F0E5] p-5">
                <p className="text-sm font-bold text-[#34332F]">
                  No support ticket linked yet
                </p>
                <p className="mt-1 text-xs leading-5 text-[#898477]">
                  Your complaint has not been converted into a support ticket.
                  You can check its status from your complaints page.
                </p>
              </div>
            )}

          </div>
        </div>

        {/* Footer */}
        <p className="mt-7 text-center text-xs text-[#A49C8E]">
          TicketFlow · Your support, organised.
        </p>

      </div>
    </div>
  );
}

export default ComplaintDetails;
