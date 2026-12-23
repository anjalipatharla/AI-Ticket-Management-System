import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  RefreshCw,
  Search,
  AlertCircle,
  CheckCircle,
  Sparkles,
  Clock,
  FileText,
  UserRound,
  Tag,
  ArrowRight,
  Inbox,
  CalendarDays,
  LoaderCircle,
} from "lucide-react";
import { apiFetch } from "../../utils/api";

function PendingComplaints() {
  const [complaints, setComplaints] = useState([]);
  const [priorities, setPriorities] = useState({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [convertingId, setConvertingId] = useState(null);
  const [successMessage, setSuccessMessage] = useState("");

  const fetchComplaints = async () => {
    try {
      setLoading(true);
      setError("");
      setSuccessMessage("");

      const response = await apiFetch("/complaints/pending/");

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.detail || "Unable to load pending complaints."
        );
      }

      const complaintList = Array.isArray(data)
        ? data
        : data.results || [];

      setComplaints(complaintList);

      setPriorities((previous) => {
        const updated = { ...previous };

        complaintList.forEach((complaint) => {
          if (!updated[complaint.id]) {
            updated[complaint.id] =
              complaint.ai_suggested_priority || "MEDIUM";
          }
        });

        return updated;
      });
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(() => fetchComplaints());
  }, []);

  const handleConvert = async (complaint) => {
    try {
      setConvertingId(complaint.id);
      setError("");
      setSuccessMessage("");

      const response = await apiFetch(
        `/complaints/${complaint.id}/convert/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            priority: priorities[complaint.id] || "MEDIUM",
          }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.error ||
            data.detail ||
            "Unable to convert complaint."
        );
      }

      setComplaints((previous) =>
        previous.filter((item) => item.id !== complaint.id)
      );

      setSuccessMessage(
        `Complaint converted successfully. Ticket: ${data.ticket_number}`
      );
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setConvertingId(null);
    }
  };

  const filteredComplaints = complaints.filter((complaint) => {
    const searchText = search.trim().toLowerCase();

    return (
      complaint.subject?.toLowerCase().includes(searchText) ||
      complaint.customer_username?.toLowerCase().includes(searchText) ||
      complaint.category?.toLowerCase().includes(searchText)
    );
  });

  const getPriorityStyle = (priority) => {
    const styles = {
      HIGH: "bg-[#FCE8E3] text-[#A33D29] border-[#F2C9BE]",
      MEDIUM: "bg-[#F9EED8] text-[#94651C] border-[#EEDCB7]",
      LOW: "bg-[#E8EFE3] text-[#58734E] border-[#D4E1CB]",
    };

    return (
      styles[priority] ||
      "bg-[#F0EDE6] text-[#6D685E] border-[#E3DBCD]"
    );
  };

  const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
      return "Not available";
    }

    return parsedDate.toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="min-h-screen bg-[#F5F0E5] px-4 py-6 sm:px-6 lg:px-10">
      <div className="mx-auto max-w-7xl">

        {/* Back navigation */}
        <Link
          to="/agent-dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#963E27] transition hover:text-[#B64F32]"
        >
          <ArrowLeft size={17} />
          Back to Agent Dashboard
        </Link>

        {/* Page heading */}
        <div className="mt-7 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#E7CFC0] bg-[#F8E9DE] px-3 py-1.5 text-xs font-semibold text-[#963E27]">
              <Inbox size={14} />
              AGENT WORKSPACE
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#34332F] sm:text-4xl">
              Pending Complaints
            </h1>

            <p className="mt-2 max-w-xl text-sm leading-6 text-[#898477]">
              Review customer complaints, understand AI insights, and
              convert them into support tickets.
            </p>
          </div>

          <button
            onClick={fetchComplaints}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-4 py-3 text-sm font-semibold text-[#514D44] shadow-sm transition hover:border-[#D18B6B] hover:bg-white disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>

        {/* Statistics */}
        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#898477]">
                  Pending Complaints
                </p>
                <p className="mt-3 text-3xl font-bold text-[#34332F]">
                  {complaints.length}
                </p>
                <p className="mt-1 text-xs text-[#898477]">
                  Awaiting agent review
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#F8E9DE] text-[#B64F32]">
                <FileText size={23} />
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-[#898477]">
                  Matching Search Results
                </p>
                <p className="mt-3 text-3xl font-bold text-[#34332F]">
                  {filteredComplaints.length}
                </p>
                <p className="mt-1 text-xs text-[#898477]">
                  Based on your search
                </p>
              </div>

              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEE9DC] text-[#79725F]">
                <Search size={23} />
              </div>
            </div>
          </div>
        </div>

        {/* Search */}
        <div className="relative mt-7">
          <Search
            size={19}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-[#A29A8A]"
          />

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by subject, customer or category..."
            className="w-full rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] py-3.5 pl-12 pr-4 text-sm text-[#34332F] outline-none transition placeholder:text-[#A29A8A] focus:border-[#C98263] focus:ring-2 focus:ring-[#D18B6B]/20"
          />
        </div>

        {/* Success message */}
        {successMessage && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#D4E1CB] bg-[#EDF3E8] p-4 text-sm text-[#58734E]">
            <CheckCircle size={19} className="mt-0.5 shrink-0" />
            <div>
              <p className="font-semibold">Complaint converted</p>
              <p className="mt-1">{successMessage}</p>
            </div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#F2C9BE] bg-[#FCEEEA] p-4 text-sm text-[#A33D29]">
            <AlertCircle size={19} className="mt-0.5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Complaint list heading */}
        <div className="mt-9 mb-5 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#34332F]">
              Complaint Queue
            </h2>
            <p className="mt-1 text-xs text-[#898477]">
              Review each complaint before converting it.
            </p>
          </div>

          <span className="rounded-full border border-[#E3DBCD] bg-[#FFFCF6] px-3 py-1.5 text-xs font-semibold text-[#6D685E]">
            {filteredComplaints.length} results
          </span>
        </div>

        {/* Complaint cards */}
        <div className="space-y-5">
          {loading ? (
            <div className="rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-14 text-center shadow-sm">
              <LoaderCircle
                size={30}
                className="mx-auto animate-spin text-[#B64F32]"
              />
              <p className="mt-4 text-sm font-medium text-[#898477]">
                Loading complaints...
              </p>
            </div>
          ) : filteredComplaints.length === 0 ? (
            <div className="rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] px-5 py-16 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#E8EFE3] text-[#66815A]">
                <CheckCircle size={28} />
              </div>

              <h2 className="mt-4 text-lg font-bold text-[#34332F]">
                {search ? "No matching complaints" : "All caught up!"}
              </h2>

              <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#898477]">
                {search
                  ? "Try another search term to find a complaint."
                  : "There are currently no pending complaints in your queue."}
              </p>

              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="mt-5 text-sm font-semibold text-[#B64F32] hover:underline"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            filteredComplaints.map((complaint) => (
              <article
                key={complaint.id}
                className="overflow-hidden rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] shadow-sm transition hover:border-[#D8B9A5]"
              >
                {/* Card header */}
                <div className="flex flex-col justify-between gap-4 border-b border-[#EAE3D7] p-5 sm:flex-row sm:items-start sm:p-6">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#A29A8A]">
                        Complaint #{complaint.id}
                      </span>

                      <span className="rounded-full border border-[#EEDCB7] bg-[#F9EED8] px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#94651C]">
                        PENDING
                      </span>
                    </div>

                    <h3 className="mt-3 break-words text-lg font-bold text-[#34332F] sm:text-xl">
                      {complaint.subject || "Untitled complaint"}
                    </h3>

                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#898477]">
                      <span className="inline-flex items-center gap-1.5">
                        <UserRound size={14} />
                        {complaint.customer_username || "Unknown customer"}
                      </span>

                      <span className="inline-flex items-center gap-1.5">
                        <CalendarDays size={14} />
                        {formatDate(complaint.created_at)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-start rounded-lg bg-[#F5F0E5] px-3 py-2 text-xs font-semibold text-[#6D685E]">
                    <Tag size={14} />
                    {complaint.category?.replaceAll("_", " ") || "General"}
                  </div>
                </div>

                <div className="p-5 sm:p-6">
                  {/* Description */}
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#A29A8A]">
                      Complaint Description
                    </p>

                    <p className="mt-3 whitespace-pre-wrap break-words text-sm leading-7 text-[#625E55]">
                      {complaint.description || "No description provided."}
                    </p>
                  </div>

                  {/* AI Analysis */}
                  {(complaint.ai_summary ||
                    complaint.ai_sentiment ||
                    complaint.ai_suggested_priority) && (
                    <div className="mt-6 rounded-xl border border-[#E6D9E9] bg-[#F7F0F7] p-4 sm:p-5">
                      <div className="flex items-center gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EDE0EF] text-[#815A88]">
                          <Sparkles size={17} />
                        </div>

                        <div>
                          <p className="text-sm font-bold text-[#614A68]">
                            AI Analysis
                          </p>
                          <p className="text-[11px] text-[#8B7890]">
                            AI-generated complaint insights
                          </p>
                        </div>
                      </div>

                      {complaint.ai_summary && (
                        <p className="mt-4 text-sm leading-6 text-[#62576A]">
                          {complaint.ai_summary}
                        </p>
                      )}

                      <div className="mt-4 flex flex-wrap gap-2">
                        {complaint.ai_suggested_priority && (
                          <span
                            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${getPriorityStyle(
                              complaint.ai_suggested_priority
                            )}`}
                          >
                            Suggested priority:{" "}
                            {complaint.ai_suggested_priority}
                          </span>
                        )}

                        {complaint.ai_sentiment && (
                          <span className="rounded-full border border-[#E3DBCD] bg-[#FFFCF6] px-3 py-1.5 text-xs font-semibold text-[#6D685E]">
                            Sentiment: {complaint.ai_sentiment}
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Conversion controls */}
                  <div className="mt-6 flex flex-col justify-between gap-5 border-t border-[#EAE3D7] pt-5 sm:flex-row sm:items-end">
                    <div className="w-full sm:max-w-xs">
                      <label
                        htmlFor={`priority-${complaint.id}`}
                        className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-[#898477]"
                      >
                        Ticket Priority
                      </label>

                      <select
                        id={`priority-${complaint.id}`}
                        value={priorities[complaint.id] || "MEDIUM"}
                        onChange={(e) =>
                          setPriorities((previous) => ({
                            ...previous,
                            [complaint.id]: e.target.value,
                          }))
                        }
                        className="w-full rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-4 py-3 text-sm font-semibold text-[#514D44] outline-none transition focus:border-[#C98263] focus:ring-2 focus:ring-[#D18B6B]/20"
                      >
                        <option value="LOW">Low Priority</option>
                        <option value="MEDIUM">Medium Priority</option>
                        <option value="HIGH">High Priority</option>
                      </select>

                      <p className="mt-2 text-[11px] text-[#A29A8A]">
                        Review the AI suggestion before confirming.
                      </p>
                    </div>

                    <button
                      onClick={() => handleConvert(complaint)}
                      disabled={convertingId !== null}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#B64F32] px-5 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#963E27] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      {convertingId === complaint.id ? (
                        <>
                          <LoaderCircle size={17} className="animate-spin" />
                          Converting...
                        </>
                      ) : (
                        <>
                          Convert to Ticket
                          <ArrowRight size={17} />
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Footer */}
        {!loading && complaints.length > 0 && (
          <div className="mt-7 flex items-center justify-center gap-2 pb-5 text-xs text-[#A29A8A]">
            <Clock size={14} />
            Showing {filteredComplaints.length} of {complaints.length} pending complaints
          </div>
        )}
      </div>
    </div>
  );
}

export default PendingComplaints;