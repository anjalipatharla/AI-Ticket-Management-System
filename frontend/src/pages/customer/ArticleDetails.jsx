
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  BookOpen,
  Eye,
  ArrowLeft,
  CalendarDays,
  Headphones,
  ArrowRight,
  FileText,
} from "lucide-react";
import { apiFetch } from "../../utils/api";

function ArticleDetails() {
  const { articleId } = useParams();

  const [article, setArticle] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Prevent duplicate view-count increments in React StrictMode.
  const requestedArticleId = useRef(null);

  useEffect(() => {
    if (requestedArticleId.current === articleId) return;

    requestedArticleId.current = articleId;

    const fetchArticle = async () => {
      try {
        setLoading(true);
        setError("");
        setArticle(null);

        const response = await apiFetch(
          `/knowledge/articles/${articleId}/`
        );

        if (!response.ok) {
          if (response.status === 404) {
            throw new Error("Article Not Found");
          }
          if (response.status === 401 || response.status === 403) {
            throw new Error("You are not authorized to view this article.");
          }
          throw new Error("Unable to load the article. Please try again.");
        }

        const data = await response.json();
        setArticle(data);
      } catch (err) {
        setError(err.message || "Something went wrong.");
      } finally {
        setLoading(false);
      }
    };

    fetchArticle();
  }, [articleId]);

  if (loading) {
    return (
      <>
        <style>{`
          @keyframes articleLoaderFade {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
          }

          .article-loader {
            animation: articleLoaderFade 0.4s ease-out both;
          }

          @media (prefers-reduced-motion: reduce) {
            .article-loader {
              animation: none !important;
            }
          }
        `}</style>

        <div className="flex min-h-screen items-center justify-center bg-[#F5F0E5]">
          <div className="article-loader text-center">
            <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-[#E8DDCA] border-t-[#B64F32]" />
            <p className="mt-4 text-sm font-medium text-[#898477]">
              Loading article...
            </p>
          </div>
        </div>
      </>
    );
  }

  if (error || !article) {
    return (
      <>
        <style>{`
          @keyframes articleErrorReveal {
            from {
              opacity: 0;
              transform: translateY(18px) scale(0.98);
            }
            to {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }

          .article-error-card {
            animation: articleErrorReveal 0.45s ease-out both;
          }

          .article-action {
            transition: transform 0.2s ease, background-color 0.2s ease;
          }

          .article-action:hover {
            transform: translateY(-2px);
          }

          @media (prefers-reduced-motion: reduce) {
            .article-error-card {
              animation: none !important;
            }

            .article-action {
              transition: none !important;
            }

            .article-action:hover {
              transform: none;
            }
          }
        `}</style>

        <div className="flex min-h-screen items-center justify-center bg-[#F5F0E5] p-5">
          <div className="article-error-card w-full max-w-xl rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-8 text-center shadow-sm">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1E4D6] text-[#B64F32]">
              <FileText size={25} />
            </div>

            <h2 className="mt-5 font-heading text-xl font-bold text-[#34332F]">
              {error || "Article Not Found"}
            </h2>

            <p className="mt-2 text-sm leading-6 text-[#898477]">
              The requested knowledge base article could not be found.
            </p>

            <Link
              to="/knowledge-base"
              className="article-action mt-6 inline-flex items-center gap-2 rounded-xl bg-[#B64F32] px-5 py-3 text-sm font-bold text-white hover:bg-[#963E27]"
            >
              <ArrowLeft size={16} />
              Back to Knowledge Base
            </Link>
          </div>
        </div>
      </>
    );
  }

  const publishedDate = article.published_at
    ? new Date(article.published_at).toLocaleDateString()
    : null;

  return (
    <>
      <style>{`
        @keyframes articleFadeUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @keyframes articleFadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes articleContentReveal {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .article-page-enter {
          animation: articleFadeIn 0.45s ease-out both;
        }

        .article-back-enter {
          animation: articleFadeUp 0.45s ease-out both;
        }

        .article-header-enter {
          animation: articleFadeUp 0.6s ease-out 0.08s both;
        }

        .article-content-enter {
          animation: articleContentReveal 0.6s ease-out 0.2s both;
        }

        .article-help-enter {
          animation: articleFadeUp 0.55s ease-out 0.3s both;
        }

        .article-footer-enter {
          animation: articleFadeIn 0.55s ease-out 0.4s both;
        }

        .article-content-card {
          transition:
            border-color 0.25s ease,
            box-shadow 0.25s ease;
        }

        .article-content-card:hover {
          border-color: #D8C8B4;
          box-shadow: 0 10px 28px rgba(52, 51, 47, 0.045);
        }

        .article-action {
          transition:
            transform 0.2s ease,
            background-color 0.2s ease,
            box-shadow 0.2s ease;
        }

        .article-action:hover {
          transform: translateY(-2px);
          box-shadow: 0 5px 14px rgba(150, 62, 39, 0.16);
        }

        @media (prefers-reduced-motion: reduce) {
          .article-page-enter,
          .article-back-enter,
          .article-header-enter,
          .article-content-enter,
          .article-help-enter,
          .article-footer-enter {
            animation: none !important;
          }

          .article-content-card,
          .article-action {
            transition: none !important;
          }

          .article-action:hover {
            transform: none;
          }
        }
      `}</style>

      <div className="article-page-enter min-h-screen bg-[#F5F0E5] px-4 py-6 sm:px-6 md:px-8">
        <div className="mx-auto max-w-5xl">

          {/* Back Navigation */}
          <Link
            to="/knowledge-base"
            className="article-back-enter inline-flex items-center gap-2 text-sm font-semibold text-[#898477] transition hover:text-[#B64F32]"
          >
            <ArrowLeft size={17} />
            Back to Knowledge Base
          </Link>

          {/* Article Header */}
          <div className="article-header-enter relative mt-6 overflow-hidden rounded-[24px] bg-[#34332F] px-6 py-9 text-[#FFFCF6] shadow-sm md:px-10 md:py-11">
            <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border-[35px] border-white/5" />
            <div className="pointer-events-none absolute -bottom-28 right-36 h-64 w-64 rounded-full bg-[#B64F32]/20 blur-2xl" />

            <div className="relative z-10">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-[#E8DDCA]">
                <BookOpen size={14} />
                KNOWLEDGE BASE ARTICLE
              </div>

              <div className="mt-6">
                <span className="inline-flex rounded-full bg-[#B64F32] px-3.5 py-1.5 text-xs font-bold text-white">
                  {article.category_name || "General"}
                </span>

                <h1 className="mt-5 max-w-3xl font-heading text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl md:text-4xl">
                  {article.title}
                </h1>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-[#D7D0C3]">
                <span className="inline-flex items-center gap-2">
                  <Eye size={16} />
                  {article.views_count} views
                </span>

                {publishedDate && (
                  <span className="inline-flex items-center gap-2">
                    <CalendarDays size={16} />
                    Published: {publishedDate}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Article Content */}
          <div className="article-content-enter article-content-card mt-6 rounded-2xl border border-[#E3DBCD] bg-[#FFFCF6] p-6 shadow-sm sm:p-8 md:p-10">
            <div className="flex items-center gap-3 border-b border-[#E3DBCD] pb-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1E4D6] text-[#B64F32]">
                <FileText size={19} />
              </div>

              <div>
                <h2 className="font-heading text-lg font-bold text-[#34332F]">
                  Article Content
                </h2>
                <p className="mt-0.5 text-xs text-[#898477]">
                  Read the information and follow the recommended steps.
                </p>
              </div>
            </div>

            <div className="mt-7 whitespace-pre-wrap break-words text-sm leading-8 text-[#686359] sm:text-base">
              {article.content || "No content available for this article."}
            </div>
          </div>

          {/* Need More Help */}
          <div className="article-help-enter mt-6 overflow-hidden rounded-2xl border border-[#E3DBCD] bg-[#E8DDCA]/50 p-6 sm:p-8">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#FFFCF6] text-[#B64F32] shadow-sm">
                  <Headphones size={23} />
                </div>

                <div>
                  <h3 className="font-heading text-lg font-bold text-[#34332F]">
                    Need More Help?
                  </h3>

                  <p className="mt-2 max-w-xl text-sm leading-6 text-[#777164]">
                    If this article does not solve your problem, submit a
                    complaint to our support team for further assistance.
                  </p>
                </div>
              </div>

              <Link
                to="/create-ticket"
                className="article-action inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-[#B64F32] px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-[#963E27]"
              >
                Create a Complaint
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          {/* Footer */}
          <div className="article-footer-enter mt-8 border-t border-[#E3DBCD] py-5 text-center">
            <Link
              to="/knowledge-base"
              className="inline-flex items-center gap-2 text-xs font-bold text-[#B64F32] transition hover:text-[#963E27]"
            >
              <ArrowLeft size={14} />
              Explore More Articles
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}

export default ArticleDetails;
