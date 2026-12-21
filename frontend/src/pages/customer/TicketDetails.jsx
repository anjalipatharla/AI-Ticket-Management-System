
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { apiFetch } from "../../utils/api";

function TicketDetails() {
  const { ticketId } = useParams();

  const [ticket, setTicket] = useState(null);
  const [role, setRole] = useState("");
  const [messages, setMessages] = useState([]);
  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedStatus, setSelectedStatus] = useState("");
  const [selectedPriority, setSelectedPriority] = useState("");

  const [savingTicket, setSavingTicket] = useState(false);
  const [ticketUpdateMessage, setTicketUpdateMessage] = useState("");
  const [ticketUpdateError, setTicketUpdateError] = useState("");

  const [newMessage, setNewMessage] = useState("");
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageError, setMessageError] = useState("");

  const [generatingReply, setGeneratingReply] = useState(false);
  const [aiError, setAiError] = useState("");

  const [messagesError, setMessagesError] = useState("");
  const [historyError, setHistoryError] = useState("");

  const isAgent = role === "AGENT";

  async function apiRequest(endpoint, options = {}) {
    const response = await apiFetch(endpoint, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const data =
      response.status === 204
        ? null
        : await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data?.detail ||
          data?.error ||
          data?.message ||
          "Something went wrong. Please try again."
      );
    }

    return data;
  }

  const getList = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.results)) return data.results;
    return [];
  };

  async function loadMessages() {
    try {
      const data = await apiRequest(`/tickets/${ticketId}/messages/`);
      setMessages(getList(data));
      setMessagesError("");
    } catch (err) {
      setMessagesError(err.message);
    }
  }

  async function loadHistory() {
    try {
      const data = await apiRequest(`/tickets/${ticketId}/history/`);
      setHistory(getList(data));
      setHistoryError("");
    } catch (err) {
      setHistoryError(err.message);
    }
  }

  useEffect(() => {
    let isMounted = true;

    async function fetchTicketDetails() {
      setLoading(true);
      setError("");

      try {
        const [ticketResult, profileResult] = await Promise.allSettled([
          apiRequest(`/tickets/${ticketId}/`),
          apiRequest("/accounts/profile/"),
        ]);

        if (ticketResult.status === "rejected") {
          throw ticketResult.reason;
        }

        if (!isMounted) return;

        const ticketData = ticketResult.value;

        setTicket(ticketData);
        setSelectedStatus(ticketData.status);
        setSelectedPriority(ticketData.priority);

        if (profileResult.status === "fulfilled") {
          const userRole = profileResult.value.role || "";
          setRole(userRole);

          localStorage.setItem("user_role", userRole);
        } else {
          const storedRole = localStorage.getItem("user_role") || "";
          setRole(storedRole);
        }

        const [messagesResult, historyResult] = await Promise.allSettled([
          apiRequest(`/tickets/${ticketId}/messages/`),
          apiRequest(`/tickets/${ticketId}/history/`),
        ]);

        if (!isMounted) return;

        if (messagesResult.status === "fulfilled") {
          setMessages(getList(messagesResult.value));
          setMessagesError("");
        } else {
          setMessagesError(messagesResult.reason.message);
        }

        if (historyResult.status === "fulfilled") {
          setHistory(getList(historyResult.value));
          setHistoryError("");
        } else {
          setHistoryError(historyResult.reason.message);
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message);
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    fetchTicketDetails();

    return () => {
      isMounted = false;
    };
  }, [ticketId]);

  const getStatusStyle = (status) => {
    const styles = {
      OPEN: "bg-[#F5E5DF] text-[#A94B32]",
      IN_PROGRESS: "bg-[#F5EDD9] text-[#96712D]",
      RESOLVED: "bg-[#E8EBDD] text-[#687B50]",
      CLOSED: "bg-[#EAE5DC] text-[#777064]",
    };

    return styles[status] || "bg-[#EAE5DC] text-[#777064]";
  };

  const getPriorityStyle = (priority) => {
    const styles = {
      HIGH: "bg-[#F5E5DF] text-[#A94B32]",
      MEDIUM: "bg-[#F5EDD9] text-[#96712D]",
      LOW: "bg-[#E8EBDD] text-[#687B50]",
    };

    return styles[priority] || "bg-[#EAE5DC] text-[#777064]";
  };

  const formatDate = (date) => {
    if (!date) return "—";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "—";

    return parsedDate.toLocaleString("en-IN");
  };

  async function handleTicketUpdate(event) {
    event.preventDefault();

    setSavingTicket(true);
    setTicketUpdateMessage("");
    setTicketUpdateError("");

    try {
      const updatedTicket = await apiRequest(
        `/tickets/${ticketId}/update/`,
        {
          method: "PATCH",
          body: JSON.stringify({
            status: selectedStatus,
            priority: selectedPriority,
          }),
        }
      );

      setTicket((previous) => ({
        ...previous,
        ...updatedTicket,
      }));

      setSelectedStatus(updatedTicket.status);
      setSelectedPriority(updatedTicket.priority);

      setTicketUpdateMessage("Ticket updated successfully.");

      await loadHistory();
    } catch (err) {
      setTicketUpdateError(err.message);
    } finally {
      setSavingTicket(false);
    }
  }

  async function handleSendMessage(event) {
    event.preventDefault();

    if (!newMessage.trim()) return;

    setSendingMessage(true);
    setMessageError("");

    try {
      const createdMessage = await apiRequest(
        `/tickets/${ticketId}/messages/`,
        {
          method: "POST",
          body: JSON.stringify({
            message: newMessage.trim(),
          }),
        }
      );

      setMessages((previous) => [...previous, createdMessage]);
      setNewMessage("");

      await loadHistory();

      const updatedTicket = await apiRequest(`/tickets/${ticketId}/`);
      setTicket(updatedTicket);
    } catch (err) {
      setMessageError(err.message);
    } finally {
      setSendingMessage(false);
    }
  }

  async function handleGenerateAIReply() {
    setGeneratingReply(true);
    setAiError("");

    try {
      const data = await apiRequest(
        `/tickets/${ticketId}/ai-reply/`,
        {
          method: "POST",
        }
      );

      if (!data.suggested_reply) {
        throw new Error("The AI did not generate a reply.");
      }

      setNewMessage(data.suggested_reply);
    } catch (err) {
      setAiError(err.message);
    } finally {
      setGeneratingReply(false);
    }
  }

  const dashboardPath =
    role === "ADMIN"
      ? "/admin-dashboard"
      : role === "AGENT"
        ? "/agent-dashboard"
        : "/dashboard";

  const ticketsPath =
    role === "AGENT"
      ? "/agent/my-tickets"
      : "/my-tickets";

  const showTicketsBreadcrumb = role !== "ADMIN";

  const ticketsLabel =
    role === "ADMIN"
      ? "Admin Workspace"
      : role === "AGENT"
        ? "My Assigned Tickets"
        : "My Tickets";

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F0E5] p-8 text-sm text-[#898477]">
        Loading ticket details...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F0E5] p-8 text-center">
        <p className="text-sm text-[#B64F32]">{error}</p>

        <Link
          to={ticketsPath}
          className="ticket-details-button mt-5 rounded-xl bg-[#B64F32] px-5 py-3 text-sm font-semibold text-white hover:bg-[#963E27]"
        >
          Back to Tickets
        </Link>
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F0E5] text-[#898477]">
        Ticket not found.
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F0E5] px-5 py-8 md:px-10 md:py-10">
      <style>{`
        @keyframes ticketDetailsFadeUp {
          from {
            opacity: 0;
            transform: translateY(16px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes ticketDetailsFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .ticket-details-enter {
          animation: ticketDetailsFadeUp 0.6s ease-out both;
        }

        .ticket-details-section {
          animation: ticketDetailsFadeUp 0.65s ease-out both;
        }

        .ticket-details-item {
          opacity: 0;
          animation: ticketDetailsFadeIn 0.45s ease-out both;
        }

        .ticket-details-card {
          transition: border-color 0.25s ease, box-shadow 0.25s ease;
        }

        .ticket-details-card:hover {
          border-color: #D8C8B4;
          box-shadow: 0 8px 20px rgba(75, 60, 40, 0.05);
        }

        .ticket-details-button {
          transition: transform 0.2s ease, background-color 0.2s ease,
            border-color 0.2s ease, color 0.2s ease;
        }

        .ticket-details-button:hover:not(:disabled) {
          transform: translateY(-2px);
        }

        @media (prefers-reduced-motion: reduce) {
          .ticket-details-enter,
          .ticket-details-section,
          .ticket-details-item {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }

          .ticket-details-card,
          .ticket-details-button {
            transition: none !important;
          }

          .ticket-details-button:hover:not(:disabled) {
            transform: none !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-5xl">

        {/* Breadcrumbs */}
        <div className="ticket-details-enter mb-7 flex flex-wrap items-center gap-3 text-xs">
          <Link
            to={dashboardPath}
            className="font-semibold text-[#898477] hover:text-[#B64F32]"
          >
            Dashboard
          </Link>

          {showTicketsBreadcrumb && (
            <>
              <span className="text-[#C9BDAA]">/</span>

              <Link
                to={ticketsPath}
                className="font-semibold text-[#898477] hover:text-[#B64F32]"
              >
                {ticketsLabel}
              </Link>
            </>
          )}

          <span className="text-[#C9BDAA]">/</span>

          <span className="font-semibold text-[#34332F]">
            Ticket Details
          </span>
        </div>

        {/* Main ticket information */}
        <div className="ticket-details-enter ticket-details-card overflow-hidden rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6]">
          <div className="bg-[#B64F32] px-6 py-7 text-[#FFFCF6] md:px-8">
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#F0C9B8]">
              Support request
            </p>

            <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <p className="text-sm font-semibold text-[#F5D9CC]">
                  {ticket.ticket_number}
                </p>

                <h1 className="mt-2 font-heading text-2xl font-extrabold leading-tight md:text-3xl">
                  {ticket.subject}
                </h1>

                <p className="mt-2 text-xs text-[#F0D6CA]">
                  Ticket ID: #{ticket.id}
                </p>
              </div>

              <span className="w-fit rounded-full border border-white/25 bg-white/15 px-4 py-2 text-xs font-bold text-white">
                {ticket.status.replaceAll("_", " ")}
              </span>
            </div>
          </div>

          <div className="p-6 md:p-8">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#B64F32]">
                Description
              </p>

              <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#514C43]">
                {ticket.description}
              </p>
            </div>

            <div className="mt-8 border-t border-[#EAE3D8] pt-7">
              <h2 className="font-heading text-lg font-bold text-[#34332F]">
                Ticket Information
              </h2>

              <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#A49C8E]">
                    Category
                  </p>

                  <p className="mt-2 text-sm font-semibold text-[#34332F]">
                    {(ticket.category || "—").replaceAll("_", " ")}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#A49C8E]">
                    Priority
                  </p>

                  <span
                    className={`mt-2 inline-flex rounded-full px-3 py-1.5 text-[10px] font-bold ${getPriorityStyle(ticket.priority)}`}
                  >
                    {ticket.priority}
                  </span>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#A49C8E]">
                    Assigned Agent
                  </p>

                  <p className="mt-2 text-sm font-semibold text-[#34332F]">
                    {ticket.assigned_agent_username || "Not assigned"}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#A49C8E]">
                    Created On
                  </p>

                  <p className="mt-2 text-sm text-[#514C43]">
                    {formatDate(ticket.created_at)}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#A49C8E]">
                    Last Updated
                  </p>

                  <p className="mt-2 text-sm text-[#514C43]">
                    {formatDate(ticket.updated_at)}
                  </p>
                </div>
              </div>
            </div>

            {ticket.complaint_id && (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E3DBCD] bg-[#F5F0E5] p-4">
                <div>
                  <p className="text-sm font-bold text-[#34332F]">
                    Original Complaint
                  </p>

                  <p className="mt-1 text-xs text-[#898477]">
                    CMP-{ticket.complaint_id}
                  </p>
                </div>

                <Link
                  to={`/complaints/${ticket.complaint_id}`}
                  className="ticket-details-button text-sm font-bold text-[#B64F32] hover:text-[#963E27]"
                >
                  View Complaint →
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Agent management */}
        {isAgent && (
          <section
            className="ticket-details-section ticket-details-card mt-6 rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-6 md:p-8"
            style={{ animationDelay: "60ms" }}
          >
            <div className="mb-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#B64F32]">
                Agent workspace
              </p>

              <h2 className="mt-2 font-heading text-xl font-bold text-[#34332F]">
                Manage Ticket
              </h2>

              <p className="mt-1 text-sm text-[#898477]">
                Update the ticket status and priority.
              </p>
            </div>

            <form onSubmit={handleTicketUpdate}>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-xs font-bold text-[#514C43]">
                    Ticket Status
                  </label>

                  <select
                    value={selectedStatus}
                    onChange={(event) => setSelectedStatus(event.target.value)}
                    className="w-full rounded-xl border border-[#E3DBCD] bg-[#F9F5ED] px-4 py-3 text-sm text-[#34332F] outline-none focus:border-[#B64F32]"
                  >
                    <option value="OPEN">Open</option>
                    <option value="IN_PROGRESS">In Progress</option>
                    <option value="RESOLVED">Resolved</option>
                    <option value="CLOSED">Closed</option>
                  </select>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold text-[#514C43]">
                    Priority
                  </label>

                  <select
                    value={selectedPriority}
                    onChange={(event) => setSelectedPriority(event.target.value)}
                    className="w-full rounded-xl border border-[#E3DBCD] bg-[#F9F5ED] px-4 py-3 text-sm text-[#34332F] outline-none focus:border-[#B64F32]"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
              </div>

              {ticketUpdateMessage && (
                <p className="mt-4 text-sm font-medium text-[#687B50]">
                  {ticketUpdateMessage}
                </p>
              )}

              {ticketUpdateError && (
                <p className="mt-4 text-sm text-[#B64F32]">
                  {ticketUpdateError}
                </p>
              )}

              <button
                type="submit"
                disabled={savingTicket}
                className="ticket-details-button mt-6 rounded-xl bg-[#B64F32] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#963E27] disabled:opacity-60"
              >
                {savingTicket ? "Saving..." : "Save Changes"}
              </button>
            </form>
          </section>
        )}

        {/* Conversation */}
        <section
          className="ticket-details-section ticket-details-card mt-6 rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-6 md:p-8"
          style={{ animationDelay: "120ms" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#B64F32]">
                Communication
              </p>

              <h2 className="mt-2 font-heading text-xl font-bold text-[#34332F]">
                Ticket Conversation
              </h2>

              <p className="mt-1 text-sm text-[#898477]">
                Messages related to this support request.
              </p>
            </div>

            <button
              type="button"
              onClick={loadMessages}
              className="ticket-details-button rounded-lg border border-[#E3DBCD] px-4 py-2 text-xs font-bold text-[#6F675B] hover:border-[#B64F32] hover:text-[#B64F32]"
            >
              ↻ Refresh
            </button>
          </div>

          {messagesError && (
            <p className="mt-4 rounded-lg bg-[#F5E5DF] p-3 text-sm text-[#A94B32]">
              {messagesError}
            </p>
          )}

          <div className="mt-6 space-y-4">
            {messages.length === 0 ? (
              <p className="rounded-xl bg-[#F5F0E5] p-6 text-center text-sm text-[#898477]">
                No messages yet.
              </p>
            ) : (
              messages.map((message, index) => (
                <div
                  key={message.id}
                  style={{ animationDelay: `${index * 70}ms` }}
                  className="ticket-details-item rounded-xl border border-[#EAE3D8] bg-[#FAF7F0] p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#34332F]">
                      {message.sender_username || "User"}
                    </p>

                    <p className="text-[11px] text-[#A49C8E]">
                      {formatDate(message.created_at)}
                    </p>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#514C43]">
                    {message.message}
                  </p>
                </div>
              ))
            )}
          </div>

          {/* Message composer */}
          <form
            onSubmit={handleSendMessage}
            className="mt-7 border-t border-[#EAE3D8] pt-6"
          >
            <label className="mb-3 block text-sm font-bold text-[#34332F]">
              Write a Message
            </label>

            <textarea
              value={newMessage}
              onChange={(event) => setNewMessage(event.target.value)}
              rows={4}
              placeholder="Type your message here..."
              className="w-full resize-y rounded-xl border border-[#E3DBCD] bg-[#F9F5ED] p-4 text-sm text-[#34332F] outline-none placeholder:text-[#A49C8E] focus:border-[#B64F32]"
            />

            {messageError && (
              <p className="mt-3 text-sm text-[#B64F32]">
                {messageError}
              </p>
            )}

            <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              {isAgent ? (
                <div>
                  <button
                    type="button"
                    onClick={handleGenerateAIReply}
                    disabled={generatingReply}
                    className="ticket-details-button rounded-xl border border-[#DCC9E8] bg-[#F3EDF7] px-4 py-3 text-sm font-bold text-[#76558D] transition hover:bg-[#EDE3F3] disabled:opacity-60"
                  >
                    {generatingReply ? "Generating..." : "✦ Generate AI Reply"}
                  </button>

                  {aiError && (
                    <p className="mt-2 text-sm text-[#B64F32]">
                      {aiError}
                    </p>
                  )}

                  <p className="mt-2 text-[11px] text-[#898477]">
                    AI suggestions are inserted into the message box for review.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-[#898477]">
                  Send a message about your ticket.
                </p>
              )}

              <button
                type="submit"
                disabled={sendingMessage || !newMessage.trim()}
                className="ticket-details-button rounded-xl bg-[#B64F32] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#963E27] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {sendingMessage ? "Sending..." : "Send Message →"}
              </button>
            </div>
          </form>
        </section>

        {/* Ticket history */}
        <section
          className="ticket-details-section ticket-details-card mt-6 rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-6 md:p-8"
          style={{ animationDelay: "220ms" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.17em] text-[#B64F32]">
                Activity log
              </p>

              <h2 className="mt-2 font-heading text-xl font-bold text-[#34332F]">
                Ticket History
              </h2>

              <p className="mt-1 text-sm text-[#898477]">
                Record of changes made to this ticket.
              </p>
            </div>

            <button
              type="button"
              onClick={loadHistory}
              className="ticket-details-button rounded-lg border border-[#E3DBCD] px-4 py-2 text-xs font-bold text-[#6F675B] hover:border-[#B64F32] hover:text-[#B64F32]"
            >
              ↻ Refresh
            </button>
          </div>

          {historyError && (
            <p className="mt-4 rounded-lg bg-[#F5E5DF] p-3 text-sm text-[#A94B32]">
              {historyError}
            </p>
          )}

          <div className="mt-6 space-y-5">
            {history.length === 0 ? (
              <p className="rounded-xl bg-[#F5F0E5] p-6 text-center text-sm text-[#898477]">
                No ticket history available.
              </p>
            ) : (
              history.map((item, index) => (
                <div
                  key={item.id}
                  style={{ animationDelay: `${index * 70}ms` }}
                  className="ticket-details-item border-l-[3px] border-[#C77B5F] py-1 pl-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#34332F]">
                      {(item.action || "").replaceAll("_", " ")}
                    </p>

                    <p className="text-[11px] text-[#A49C8E]">
                      {formatDate(item.created_at)}
                    </p>
                  </div>

                  <p className="mt-1 text-xs text-[#898477]">
                    Changed by: {item.changed_by_username || "System"}
                  </p>

                  {(item.old_value || item.new_value) && (
                    <p className="mt-2 text-sm text-[#514C43]">
                      {item.old_value || "—"} → {item.new_value || "—"}
                    </p>
                  )}

                  {item.comment && (
                    <p className="mt-2 text-sm leading-6 text-[#6F675B]">
                      {item.comment}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </section>

        <p className="mt-7 text-center text-xs text-[#A49C8E]">
          TicketFlow · Your support, organised.
        </p>
      </div>
    </div>
  );
}

export default TicketDetails;
