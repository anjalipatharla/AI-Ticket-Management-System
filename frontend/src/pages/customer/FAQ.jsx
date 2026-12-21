import { apiFetch } from "../../utils/api";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  Search,
  HelpCircle,
  ChevronDown,
  Eye,
  MessageCircleQuestion,
  Headphones,
  ArrowRight,
  BookOpen,
} from "lucide-react";

function FAQ() {
  const [faqs, setFaqs] = useState([]);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("ALL");
  const [expandedFaq, setExpandedFaq] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchFAQs = async () => {
      try {
        const response = await apiFetch("/faqs/");

        if (!response.ok) {
          throw new Error("Unable to load FAQs. Please try again.");
        }

        const data = await response.json();
        setFaqs(Array.isArray(data) ? data : data.results || []);
      } catch (err) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchFAQs();
  }, []);

  const categories = useMemo(() => {
    return [
      "ALL",
      ...new Set(faqs.map((faq) => faq.category_name).filter(Boolean)),
    ];
  }, [faqs]);

  const filteredFAQs = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return faqs.filter((faq) => {
      const question = (faq.question || "").toLowerCase();
      const answer = (faq.answer || "").toLowerCase();
      const category = (faq.category_name || "").toLowerCase();

      const matchesSearch =
        question.includes(searchText) ||
        answer.includes(searchText) ||
        category.includes(searchText);

      const matchesCategory =
        activeCategory === "ALL" ||
        faq.category_name === activeCategory;

      return matchesSearch && matchesCategory;
    });
  }, [faqs, search, activeCategory]);

  const toggleFAQ = (id) => {
    setExpandedFaq((current) => (current === id ? null : id));
  };

  return (
    <div className="min-h-screen bg-[#F5F0E5] px-4 py-6 sm:px-6 md:px-8">
      <div className="mx-auto max-w-5xl">

        {/* Back Navigation */}
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#898477] transition hover:text-[#B64F32]"
        >
          <ArrowLeft size={17} />
          Back to Dashboard
        </Link>

        {/* Hero Section */}
        <section className="relative mt-6 overflow-hidden rounded-[24px] bg-[#34332F] px-6 py-9 text-[#FFFCF6] shadow-sm md:px-10 md:py-11">
          <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
          <div className="pointer-events-none absolute -bottom-28 right-36 h-64 w-64 rounded-full bg-[#B64F32]/20 blur-2xl" />

          <div className="relative z-10">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-[#E8DDCA]">
              <MessageCircleQuestion size={14} />
              CUSTOMER SUPPORT
            </div>

            <div className="mt-5 flex items-start gap-4">
              <div className="hidden h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#B64F32] sm:flex">
                <HelpCircle size={29} />
              </div>

              <div>
                <h1 className="font-heading text-2xl font-extrabold tracking-tight sm:text-3xl md:text-4xl">
                  Frequently Asked Questions
                </h1>

                <p className="mt-3 max-w-xl text-sm leading-7 text-[#D7D0C3] sm:text-base">
                  Find answers to common questions, understand how things
                  work, and get the help you need quickly.
                </p>
              </div>
            </div>

            {/* Search */}
            <div className="relative mt-8 max-w-2xl">
              <Search
                className="absolute left-4 top-1/2 -translate-y-1/2 text-[#898477]"
                size={20}
              />

              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search questions or answers..."
                className="w-full rounded-xl border border-[#E3DBCD] bg-[#FFFCF6] py-4 pl-12 pr-4 text-sm text-[#34332F] outline-none placeholder:text-[#A49D91] transition focus:border-[#B64F32] focus:ring-4 focus:ring-[#B64F32]/15"
              />

              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-[#898477] transition hover:text-[#B64F32]"
                >
                  ×
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Category Filters */}
        <section className="mt-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8DDCA] text-[#B64F32]">
              <MessageCircleQuestion size={19} />
            </div>

            <div>
              <h2 className="font-heading text-lg font-bold text-[#34332F]">
                Browse Topics
              </h2>
              <p className="mt-0.5 text-xs text-[#898477]">
                Choose a category to find relevant answers
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setActiveCategory(category);
                  setExpandedFaq(null);
                }}
                className={`rounded-full border px-4 py-2.5 text-sm font-semibold transition ${
                  activeCategory === category
                    ? "border-[#B64F32] bg-[#B64F32] text-white shadow-sm"
                    : "border-[#E3DBCD] bg-[#FFFCF6] text-[#686359] hover:border-[#B64F32] hover:text-[#B64F32]"
                }`}
              >
                {category === "ALL" ? "All Questions" : category}
              </button>
            ))}
          </div>
        </section>

        {/* FAQ List */}
        <section className="mt-9">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#B64F32]">
                HELP CENTER
              </p>

              <h2 className="mt-1 font-heading text-xl font-bold text-[#34332F]">
                Questions & Answers
              </h2>
            </div>

            {!loading && !error && (
              <span className="rounded-full border border-[#E3DBCD] bg-[#FFFCF6] px-3.5 py-2 text-xs font-semibold text-[#898477]">
                {filteredFAQs.length}{" "}
                {filteredFAQs.length === 1 ? "question" : "questions"} found
              </span>
            )}
          </div>

          {loading ? (
            <div className="mt-6 rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-12 text-center shadow-sm">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#E8DDCA] border-t-[#B64F32]" />
              <p className="mt-4 text-sm font-medium text-[#898477]">
                Loading FAQs...
              </p>
            </div>
          ) : error ? (
            <div className="mt-6 rounded-2xl border border-red-200 bg-[#FFFCF6] p-10 text-center shadow-sm">
              <p className="font-semibold text-red-600">{error}</p>
            </div>
          ) : filteredFAQs.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-12 text-center shadow-sm">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1E4D6] text-[#B64F32]">
                <HelpCircle size={28} />
              </div>

              <h2 className="mt-4 font-heading text-lg font-bold text-[#34332F]">
                No FAQs Found
              </h2>

              <p className="mt-2 text-sm text-[#898477]">
                Try another search term or select a different category.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setActiveCategory("ALL");
                  setExpandedFaq(null);
                }}
                className="mt-5 rounded-xl bg-[#B64F32] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#963E27]"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {filteredFAQs.map((faq, index) => {
                const isExpanded = expandedFaq === faq.id;

                return (
                  <div
                    key={faq.id}
                    className={`overflow-hidden rounded-2xl border bg-[#FFFCF6] shadow-sm transition ${
                      isExpanded
                        ? "border-[#D18B6B]"
                        : "border-[#E3DBCD] hover:border-[#D18B6B]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleFAQ(faq.id)}
                      aria-expanded={isExpanded}
                      className="flex w-full items-center justify-between gap-4 p-5 text-left transition hover:bg-[#F5F0E5]/60 sm:p-6"
                    >
                      <div className="flex min-w-0 items-start gap-4">
                        <div className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold sm:flex ${
                          isExpanded
                            ? "bg-[#B64F32] text-white"
                            : "bg-[#F1E4D6] text-[#B64F32]"
                        }`}>
                          {String(index + 1).padStart(2, "0")}
                        </div>

                        <div className="min-w-0">
                          <span className="inline-flex rounded-full bg-[#F1E4D6] px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-[#963E27]">
                            {faq.category_name || "General"}
                          </span>

                          <h3 className="mt-3 font-heading text-sm font-bold leading-6 text-[#34332F] sm:text-base">
                            {faq.question}
                          </h3>

                          <span className="mt-2 flex items-center gap-1.5 text-xs text-[#898477]">
                            <Eye size={14} />
                            {faq.views_count} views
                          </span>
                        </div>
                      </div>

                      <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
                        isExpanded
                          ? "rotate-180 bg-[#B64F32] text-white"
                          : "bg-[#F5F0E5] text-[#898477]"
                      }`}>
                        <ChevronDown size={19} />
                      </div>
                    </button>

                    {isExpanded && (
                      <div className="border-t border-[#E3DBCD] bg-[#F5F0E5]/60 px-5 py-5 sm:px-6 sm:py-6">
                        <div className="flex gap-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E8DDCA] text-[#B64F32]">
                            <BookOpenIcon />
                          </div>

                          <div className="min-w-0">
                            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#B64F32]">
                              ANSWER
                            </p>

                            <p className="whitespace-pre-wrap break-words text-sm leading-7 text-[#686359]">
                              {faq.answer}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Need More Help */}
        <section className="mt-9 overflow-hidden rounded-2xl border border-[#E3DBCD] bg-[#E8DDCA]/50 p-6 sm:p-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFFCF6] text-[#B64F32] shadow-sm">
                <Headphones size={23} />
              </div>

              <div>
                <h2 className="font-heading text-lg font-bold text-[#34332F]">
                  Still Need Help?
                </h2>

                <p className="mt-2 max-w-xl text-sm leading-6 text-[#777164]">
                  If you cannot find the answer to your question, submit a
                  complaint to our support team for further assistance.
                </p>
              </div>
            </div>

            <Link
              to="/create-ticket"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#B64F32] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[#963E27]"
            >
              Create a Complaint
              <ArrowRight size={16} />
            </Link>
          </div>
        </section>

        {/* Footer */}
        <div className="mt-8 border-t border-[#E3DBCD] py-5 text-center">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#B64F32] transition hover:text-[#963E27]"
          >
            <ArrowLeft size={14} />
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}

function BookOpenIcon() {
  return <BookOpen size={17} />;
}

export default FAQ;
