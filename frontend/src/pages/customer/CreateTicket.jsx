
import { useState } from "react";
import { Link } from "react-router-dom";
import { apiFetch } from "../../utils/api";

function CreateTicket() {
  const [subject, setSubject] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("ACCOUNT");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!subject.trim() || !description.trim()) {
      setError("Please fill in all fields.");
      return;
    }

    try {
      setLoading(true);

      const response = await apiFetch("/complaints/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          subject,
          description,
          category,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.detail || data.message || "Unable to create ticket."
        );
      }

      alert("Support ticket created successfully!");
      setSubject("");
      setDescription("");
      setCategory("ACCOUNT");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputStyle =
    "w-full rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] px-4 py-3.5 text-sm text-[#34332F] outline-none transition-all duration-300 placeholder:text-[#AAA293] focus:border-[#B64F32] focus:ring-2 focus:ring-[#B64F32]/10 focus:bg-white";

  const labelStyle =
    "mb-2 block text-xs font-bold tracking-wide text-[#514C43]";

  const steps = [
    {
      number: "01",
      title: "Submit complaint",
      description: "Share your issue with the relevant details.",
      color: "bg-[#F5E5DF] text-[#B64F32]",
    },
    {
      number: "02",
      title: "Team reviews it",
      description: "Our support team reviews your complaint.",
      color: "bg-[#F5E5DF] text-[#B64F32]",
    },
    {
      number: "03",
      title: "Track progress",
      description: "Follow updates from your complaints page.",
      color: "bg-[#E8EBDD] text-[#687B50]",
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F0E5] px-5 py-8 md:px-10 md:py-10">
      <style>{`
        @keyframes createTicketFadeUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes createTicketFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes createTicketError {
          0% {
            opacity: 0;
            transform: translateY(-6px);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .create-ticket-enter {
          animation: createTicketFadeUp 0.65s ease-out both;
        }

        .create-ticket-form {
          animation: createTicketFadeUp 0.7s ease-out both;
          animation-delay: 0.12s;
        }

        .create-ticket-field {
          opacity: 0;
          animation: createTicketFadeUp 0.55s ease-out both;
        }

        .create-ticket-aside {
          animation: createTicketFadeUp 0.7s ease-out both;
          animation-delay: 0.3s;
        }

        .create-ticket-step {
          opacity: 0;
          animation: createTicketFadeUp 0.5s ease-out both;
        }

        .create-ticket-error {
          animation: createTicketError 0.3s ease-out both;
        }

        .create-ticket-button {
          transition:
            transform 0.2s ease,
            background-color 0.2s ease,
            box-shadow 0.2s ease;
        }

        .create-ticket-button:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 6px 14px rgba(150, 62, 39, 0.15);
        }

        .create-ticket-info {
          transition:
            transform 0.25s ease,
            box-shadow 0.25s ease;
        }

        .create-ticket-info:hover {
          transform: translateY(-3px);
          box-shadow: 0 8px 20px rgba(75, 60, 40, 0.06);
        }

        @media (prefers-reduced-motion: reduce) {
          .create-ticket-enter,
          .create-ticket-form,
          .create-ticket-field,
          .create-ticket-aside,
          .create-ticket-step,
          .create-ticket-error {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }

          .create-ticket-button,
          .create-ticket-info {
            transition: none !important;
          }

          .create-ticket-button:hover:not(:disabled),
          .create-ticket-info:hover {
            transform: none !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-5xl">

        {/* Back navigation */}
        <Link
          to="/dashboard"
          className="create-ticket-enter inline-flex items-center gap-2 text-sm font-semibold text-[#898477] transition-colors duration-200 hover:text-[#B64F32]"
        >
          ← Back to Dashboard
        </Link>

        <div className="mt-7 grid gap-7 lg:grid-cols-[1fr_300px]">

          {/* Main form */}
          <div className="create-ticket-form overflow-hidden rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6]">

            {/* Form header */}
            <div className="relative overflow-hidden bg-[#B64F32] px-7 py-8 text-white md:px-9">
              <div className="pointer-events-none absolute -right-12 -top-16 h-48 w-48 rounded-full border border-white/10" />
              <div className="pointer-events-none absolute -right-5 -top-9 h-32 w-32 rounded-full border border-white/10" />

              <div className="relative">
                <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/70">
                  Customer support
                </p>

                <h1 className="mt-3 font-heading text-2xl font-extrabold md:text-3xl">
                  Create a Support Ticket
                </h1>

                <p className="mt-3 max-w-lg text-sm leading-6 text-white/80">
                  Tell us what went wrong. Our support team will review your
                  complaint and help you find a solution.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 p-7 md:p-9">

              {/* Subject */}
              <div
                style={{ animationDelay: "200ms" }}
                className="create-ticket-field"
              >
                <label className={labelStyle}>
                  Subject <span className="text-[#B64F32]">*</span>
                </label>

                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Briefly describe your issue"
                  className={inputStyle}
                />

                <p className="mt-2 text-[11px] text-[#A49C8E]">
                  Keep it short and specific.
                </p>
              </div>

              {/* Category */}
              <div
                style={{ animationDelay: "300ms" }}
                className="create-ticket-field"
              >
                <label className={labelStyle}>
                  Complaint Category <span className="text-[#B64F32]">*</span>
                </label>

                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={inputStyle}
                >
                  <option value="ACCOUNT">Account</option>
                  <option value="BILLING">Billing</option>
                  <option value="TECHNICAL">Technical</option>
                  <option value="OTHER">Other</option>
                </select>

                <p className="mt-2 text-[11px] text-[#A49C8E]">
                  Choose the category that best matches your issue.
                </p>
              </div>

              {/* Description */}
              <div
                style={{ animationDelay: "400ms" }}
                className="create-ticket-field"
              >
                <label className={labelStyle}>
                  Description <span className="text-[#B64F32]">*</span>
                </label>

                <textarea
                  rows={6}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Explain your issue in detail. Include any relevant information that can help our team understand the problem..."
                  className={`${inputStyle} resize-y leading-6`}
                />

                <p className="mt-2 text-[11px] text-[#A49C8E]">
                  Providing more details helps our team understand your issue.
                </p>
              </div>

              {/* Error */}
              {error && (
                <div className="create-ticket-error rounded-xl border border-[#E8B9A9] bg-[#F9EAE4] px-4 py-3">
                  <p className="text-sm font-medium text-[#A33F2A]">
                    {error}
                  </p>
                </div>
              )}

              {/* Actions */}
              <div className="create-ticket-field flex flex-col-reverse gap-3 border-t border-[#EAE3D8] pt-6 sm:flex-row sm:justify-between">

                <Link
                  to="/dashboard"
                  className="create-ticket-button inline-flex items-center justify-center rounded-xl border border-[#E3DBCD] px-6 py-3 text-sm font-semibold text-[#514C43] hover:bg-[#F5F0E5]"
                >
                  Cancel
                </Link>

                <button
                  type="submit"
                  disabled={loading}
                  className="create-ticket-button rounded-xl bg-[#B64F32] px-7 py-3 text-sm font-bold text-white hover:bg-[#963E27] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Submitting..." : "Submit Complaint →"}
                </button>

              </div>
            </form>
          </div>

          {/* Information panel */}
          <aside className="create-ticket-aside space-y-5">

            <div className="create-ticket-info rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-6">
              <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#B64F32]">
                What happens next?
              </p>

              <div className="mt-6 space-y-6">
                {steps.map((step, index) => (
                  <div
                    key={step.number}
                    style={{ animationDelay: `${400 + index * 120}ms` }}
                    className="create-ticket-step flex gap-4"
                  >
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${step.color}`}
                    >
                      {step.number}
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-[#34332F]">
                        {step.title}
                      </h3>

                      <p className="mt-1 text-xs leading-5 text-[#898477]">
                        {step.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="create-ticket-info rounded-2xl border border-[#E3DBCD] bg-[#EAE3D5] p-6">
              <h3 className="font-heading text-base font-bold text-[#34332F]">
                Need assistance?
              </h3>

              <p className="mt-2 text-xs leading-5 text-[#777064]">
                Already submitted a complaint? Check its current status and
                related ticket.
              </p>

              <Link
                to="/my-complaints"
                className="mt-4 inline-flex text-xs font-bold text-[#B64F32] transition-colors hover:text-[#963E27]"
              >
                View My Complaints →
              </Link>
            </div>

          </aside>
        </div>

        <p className="mt-8 text-center text-xs text-[#A49C8E]">
          TicketFlow · Your support, organised.
        </p>

      </div>
    </div>
  );
}

export default CreateTicket;
