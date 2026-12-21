
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  X,
  BookOpen,
  Clock,
  ArrowUpRight,
  FileText,
  Library,
} from "lucide-react";
import { apiFetch } from "../../utils/api";

function KnowledgeBase() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("ALL");

  const [articles, setArticles] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchKnowledgeBase = async () => {
      try {
        const [articlesResponse, categoriesResponse] =
          await Promise.all([
            apiFetch("/knowledge/articles/"),
            apiFetch("/knowledge/categories/"),
          ]);

        if (!articlesResponse.ok || !categoriesResponse.ok) {
          throw new Error("Unable to load Knowledge Base data.");
        }

        const articlesData = await articlesResponse.json();
        const categoriesData = await categoriesResponse.json();

        setArticles(articlesData);
        setCategories(categoriesData);
      } catch (err) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchKnowledgeBase();
  }, []);

  const filteredArticles = useMemo(() => {
    const searchText = search.trim().toLowerCase();

    return articles.filter((article) => {
      const content = article.content || "";
      const category = article.category_name || "";
      const title = article.title || "";

      const matchesSearch =
        title.toLowerCase().includes(searchText) ||
        content.toLowerCase().includes(searchText) ||
        category.toLowerCase().includes(searchText);

      const matchesCategory =
        activeCategory === "ALL" || category === activeCategory;

      return matchesSearch && matchesCategory;
    });
  }, [articles, search, activeCategory]);

  const getDescription = (content) => {
    const plainText = (content || "").replace(/<[^>]*>/g, "").trim();

    if (plainText.length <= 120) {
      return plainText;
    }

    return `${plainText.slice(0, 120)}...`;
  };

  return (
    <div className="min-h-screen bg-[#F5F0E5] px-4 py-6 sm:px-6 md:px-8">
      <style>{`
        @keyframes knowledgeFadeUp {
          from {
            opacity: 0;
            transform: translateY(18px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes knowledgeFadeIn {
          from {
            opacity: 0;
          }
          to {
            opacity: 1;
          }
        }

        @keyframes knowledgeSoftScale {
          from {
            opacity: 0;
            transform: scale(0.97);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }

        .knowledge-enter {
          animation: knowledgeFadeUp 0.6s ease-out both;
        }

        .knowledge-hero {
          animation: knowledgeSoftScale 0.7s ease-out both;
        }

        .knowledge-section {
          animation: knowledgeFadeUp 0.65s ease-out both;
        }

        .knowledge-category {
          animation: knowledgeFadeIn 0.4s ease-out both;
        }

        .knowledge-article {
          opacity: 0;
          animation: knowledgeFadeUp 0.5s ease-out both;
          transition:
            transform 0.25s ease,
            border-color 0.25s ease,
            box-shadow 0.25s ease;
        }

        .knowledge-article:hover {
          transform: translateY(-5px);
          border-color: #D18B6B;
          box-shadow: 0 10px 24px rgba(75, 60, 40, 0.07);
        }

        .knowledge-button {
          transition:
            transform 0.2s ease,
            background-color 0.2s ease,
            border-color 0.2s ease,
            color 0.2s ease;
        }

        .knowledge-button:hover:not(:disabled) {
          transform: translateY(-2px);
        }

        .knowledge-search {
          transition:
            border-color 0.25s ease,
            box-shadow 0.25s ease;
        }

        .knowledge-search:focus-within {
          border-color: #B64F32;
          box-shadow: 0 0 0 4px rgba(182, 79, 50, 0.12);
        }

        .knowledge-decoration {
          animation: knowledgeFloat 7s ease-in-out infinite;
        }

        @keyframes knowledgeFloat {
          0%, 100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-9px);
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .knowledge-enter,
          .knowledge-hero,
          .knowledge-section,
          .knowledge-category,
          .knowledge-article,
          .knowledge-decoration {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }

          .knowledge-article,
          .knowledge-button,
          .knowledge-search {
            transition: none !important;
          }

          .knowledge-article:hover,
          .knowledge-button:hover:not(:disabled) {
            transform: none !important;
          }
        }
      `}</style>

      <div className="mx-auto max-w-6xl">

        {/* Back Navigation */}
        <Link
          to="/dashboard"
          className="knowledge-enter inline-flex items-center gap-2 text-sm font-semibold text-[#898477] transition hover:text-[#B64F32]"
        >
          <span>←</span>
          Back to Dashboard
        </Link>

        {/* Hero Section */}
        <section className="knowledge-hero relative mt-6 overflow-hidden rounded-[24px] bg-[#34332F] px-6 py-9 text-[#FFFCF6] shadow-sm md:px-10 md:py-12">
          <div className="knowledge-decoration pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />

          <div className="pointer-events-none absolute -bottom-32 right-40 h-64 w-64 rounded-full bg-[#B64F32]/20 blur-2xl" />

          <div className="relative z-10 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-[#E8DDCA]">
              <BookOpen size={14} />
              SUPPORT RESOURCE CENTER
            </div>

            <h1 className="mt-5 font-heading text-3xl font-extrabold tracking-tight sm:text-4xl md:text-5xl">
              Knowledge Base
            </h1>

            <p className="mt-3 max-w-xl text-sm leading-7 text-[#D7D0C3] sm:text-base">
              Find answers, explore helpful guides, and resolve common issues
              with our collection of support articles.
            </p>

            {/* Search */}
            <div className="mt-8 max-w-2xl">
              <div className="knowledge-search relative rounded-xl border border-[#E3DBCD] bg-[#FFFCF6]">
                <Search
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-[#898477]"
                />

                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search articles, topics or keywords..."
                  className="w-full rounded-xl bg-transparent py-4 pl-12 pr-12 text-sm text-[#34332F] shadow-lg outline-none placeholder:text-[#A49D91]"
                />

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="knowledge-button absolute right-4 top-1/2 -translate-y-1/2 text-[#898477] hover:text-[#B64F32]"
                    aria-label="Clear search"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>

              <p className="mt-3 text-xs text-[#D7D0C3] sm:text-sm">
                Search for help with login, payments, technical issues and more.
              </p>
            </div>
          </div>
        </section>

        {/* Category Section */}
        <section
          className="knowledge-section mt-9"
          style={{ animationDelay: "100ms" }}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8DDCA] text-[#B64F32]">
              <Library size={19} />
            </div>

            <div>
              <h2 className="font-heading text-lg font-bold text-[#34332F]">
                Browse by Category
              </h2>

              <p className="mt-0.5 text-xs text-[#898477]">
                Explore articles by topic
              </p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2.5">
            {["ALL", ...categories.map((category) => category.name)].map(
              (category, index) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  style={{ animationDelay: `${index * 45}ms` }}
                  className={`knowledge-button knowledge-category rounded-full border px-5 py-2.5 text-sm font-semibold ${
                    activeCategory === category
                      ? "border-[#B64F32] bg-[#B64F32] text-white shadow-sm"
                      : "border-[#E3DBCD] bg-[#FFFCF6] text-[#686359] hover:border-[#B64F32] hover:text-[#B64F32]"
                  }`}
                >
                  {category === "ALL" ? "All Articles" : category}
                </button>
              )
            )}
          </div>
        </section>

        {/* Articles Section */}
        <section
          className="knowledge-section mt-10"
          style={{ animationDelay: "180ms" }}
        >
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#B64F32]">
                EXPLORE RESOURCES
              </p>

              <h2 className="mt-1 font-heading text-xl font-bold text-[#34332F]">
                Helpful Articles
              </h2>
            </div>

            <span className="rounded-full border border-[#E3DBCD] bg-[#FFFCF6] px-3.5 py-2 text-xs font-semibold text-[#898477]">
              {loading ? "Loading..." : `${filteredArticles.length} articles found`}
            </span>
          </div>

          {loading ? (
            <div className="knowledge-section mt-6 rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] px-6 py-16 text-center">
              <div className="mx-auto h-9 w-9 animate-spin rounded-full border-4 border-[#E8DDCA] border-t-[#B64F32]" />

              <p className="mt-4 text-sm font-medium text-[#898477]">
                Loading Knowledge Base articles...
              </p>
            </div>
          ) : error ? (
            <div className="knowledge-section mt-6 rounded-2xl border border-red-200 bg-[#FFFCF6] px-6 py-12 text-center">
              <p className="font-semibold text-red-600">{error}</p>

              <p className="mt-2 text-sm text-[#898477]">
                Check that your Django backend is running and try again.
              </p>
            </div>
          ) : filteredArticles.length > 0 ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredArticles.map((article, index) => (
                <Link
                  key={article.id}
                  to={`/knowledge-base/${article.id}`}
                  style={{ animationDelay: `${index * 85}ms` }}
                  className="knowledge-article group flex h-full flex-col rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-6 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="rounded-full bg-[#F1E4D6] px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-[#963E27]">
                      {article.category_name || "General"}
                    </span>

                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#F5F0E5] text-[#B64F32] transition duration-200 group-hover:bg-[#B64F32] group-hover:text-white">
                      <FileText size={17} />
                    </div>
                  </div>

                  <h3 className="mt-5 font-heading text-lg font-bold leading-7 text-[#34332F] transition group-hover:text-[#B64F32]">
                    {article.title}
                  </h3>

                  <p className="mt-2 flex-1 text-sm leading-6 text-[#898477]">
                    {getDescription(article.content)}
                  </p>

                  <div className="mt-6 flex items-center justify-between border-t border-[#E3DBCD] pt-4">
                    <div className="flex items-center gap-2 text-xs font-medium text-[#898477]">
                      <Clock size={14} />
                      {article.views_count} views
                    </div>

                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#B64F32]">
                      Read article

                      <ArrowUpRight
                        size={15}
                        className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="knowledge-section mt-6 rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] px-6 py-16 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F5F0E5] text-[#B64F32]">
                <Search size={25} />
              </div>

              <h3 className="mt-5 font-heading text-lg font-bold text-[#34332F]">
                No articles found
              </h3>

              <p className="mt-2 text-sm text-[#898477]">
                Try another search term or category.
              </p>

              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setActiveCategory("ALL");
                }}
                className="knowledge-button mt-5 rounded-xl bg-[#B64F32] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#963E27]"
              >
                Clear all filters
              </button>
            </div>
          )}
        </section>

        {/* Footer Note */}
        <div className="knowledge-enter mt-10 border-t border-[#E3DBCD] py-5 text-center">
          <p className="text-xs text-[#898477]">
            Can't find what you're looking for?{" "}
            <Link
              to="/create-ticket"
              className="font-bold text-[#B64F32] hover:underline"
            >
              Submit a complaint
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default KnowledgeBase;
