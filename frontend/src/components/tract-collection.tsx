"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { TractCard } from "@/components/tract-card";
import {
  type TractSummary,
  type WritingType,
  fetchPublicTracts,
  normalizeTagInput,
  resolveWritingType,
} from "@/lib/tracts";

type WritingFilter = "all" | WritingType;

function categoryFor(tract: TractSummary): WritingType {
  return resolveWritingType(tract);
}

export function TractCollection({ variant = "home", initialTracts }: { variant?: "home" | "archive"; initialTracts?: TractSummary[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const initialParam = useMemo(() => {
    const tagParam = searchParams.get("tag");
    if (tagParam) {
      const normalized = normalizeTagInput(tagParam);
      return normalized ? `#${normalized}` : "";
    }
    return searchParams.get("q") || "";
  }, [searchParams]);

  const [query, setQuery] = useState(initialParam);
  const [prevInitialParam, setPrevInitialParam] = useState(initialParam);
  const [tracts, setTracts] = useState<TractSummary[]>(initialTracts ?? []);
  const loadedQuery = useRef<string | null>(initialTracts ? "" : null);
  const [writingFilter, setWritingFilter] = useState<WritingFilter>("all");
  const [loading, setLoading] = useState(!initialTracts);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [retryTick, setRetryTick] = useState(0);

  if (initialParam !== prevInitialParam) {
    setPrevInitialParam(initialParam);
    setQuery(initialParam);
    setPage(1);
  }

  useEffect(() => {
    const trimmed = query.trim();
    if (loadedQuery.current === trimmed) {
      return;
    }
    let active = true;

    const isExactTagQuery = /^#[a-z0-9-]+$/i.test(trimmed);
    const params = isExactTagQuery
      ? { tag: normalizeTagInput(trimmed) }
      : trimmed
        ? { q: trimmed }
        : undefined;

    const timer = setTimeout(() => {
      setLoading(true);
      setError(null);
      fetchPublicTracts(params)
        .then((data) => {
          if (!active) return;
          loadedQuery.current = trimmed;
          setTracts(data);
          setPage(1);
        })
        .catch(() => {
          if (!active) return;
          setError("We couldn't load the library right now. Please try again in a moment.");
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    }, 140);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, retryTick]);

  function handleRetry() {
    loadedQuery.current = null;
    setError(null);
    setLoading(true);
    setRetryTick((tick) => tick + 1);
  }

  function updateSearch(nextValue: string) {
    setQuery(nextValue);
    setWritingFilter("all");
    const trimmed = nextValue.trim();
    if (!trimmed) {
      router.replace(pathname, { scroll: false });
      return;
    }
    if (/^#[a-z0-9-]+$/i.test(trimmed)) {
      router.replace(`${pathname}?tag=${encodeURIComponent(normalizeTagInput(trimmed))}#latest`, {
        scroll: false,
      });
      return;
    }
    router.replace(`${pathname}?q=${encodeURIComponent(trimmed)}#latest`, { scroll: false });
  }

  const matchingTracts = writingFilter === "all"
    ? tracts
    : tracts.filter((tract) => categoryFor(tract) === writingFilter);
  const categoryCounts = {
    reflection: tracts.filter((tract) => categoryFor(tract) === "reflection").length,
    "biblical-tract": tracts.filter((tract) => categoryFor(tract) === "biblical-tract").length,
  };
  const pageSize = variant === "archive" ? 10 : 3;
  const totalPages = Math.max(1, Math.ceil(matchingTracts.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const shownCount = variant === "home" ? Math.min(3, matchingTracts.length) : matchingTracts.length;
  const visibleTracts = matchingTracts.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  return (
    <section className={`latest-section figma-library${variant === "archive" ? " figma-library-archive" : ""}`} aria-label={variant === "home" ? "Reading library" : "Writings"} id="latest">
      {variant === "home" && (
        <header className="figma-library-intro">
          <p className="eyebrow">The reading library</p>
          <h2 id="latest-title">A place to go deeper</h2>
          <p>Take your time with a reflection, or explore what Scripture teaches through a biblical tract.</p>
        </header>
      )}

      {variant === "archive" && (
        <label className="figma-writing-search">
          <span aria-hidden="true">⌕</span>
          <input aria-label="Search writings" onChange={(event) => updateSearch(event.target.value)} placeholder="Search writings…" type="search" value={query.replace(/^#/, "")} />
        </label>
      )}

      <div className="figma-library-controls">
        <div className="tag-filter-bar" aria-label="Filter by topic">
          <button
            aria-pressed={writingFilter === "all"}
            className={`tag-filter-chip${writingFilter === "all" ? " is-active" : ""}`}
            onClick={() => setWritingFilter("all")}
            type="button"
          >
            All <span className="tag-filter-count">{tracts.length}</span>
          </button>
          {categoryCounts.reflection > 0 && (
            <button
              aria-pressed={writingFilter === "reflection"}
              className={`tag-filter-chip${writingFilter === "reflection" ? " is-active" : ""}`}
              onClick={() => setWritingFilter("reflection")}
              type="button"
            >
              Reflections <span className="tag-filter-count">{categoryCounts.reflection}</span>
            </button>
          )}
          {categoryCounts["biblical-tract"] > 0 && (
            <button
              aria-pressed={writingFilter === "biblical-tract"}
              className={`tag-filter-chip${writingFilter === "biblical-tract" ? " is-active" : ""}`}
              onClick={() => setWritingFilter("biblical-tract")}
              type="button"
            >
              Biblical tracts <span className="tag-filter-count">{categoryCounts["biblical-tract"]}</span>
            </button>
          )}
        </div>
        <div aria-live="polite" className="figma-library-status">
          <span>
            {variant === "home" && matchingTracts.length > shownCount
              ? `Showing ${shownCount} of ${matchingTracts.length} writings`
              : `Showing ${shownCount} ${shownCount === 1 ? "writing" : "writings"}`}
          </span>
          <span aria-hidden="true" className="figma-status-sep">·</span>
          <span className="figma-sort-pill">Sorted by newest</span>
        </div>
      </div>

      {error ? (
        <div className="tract-empty-state" role="alert">
          <p className="tract-empty-title">Unable to load writings</p>
          <p className="tract-empty-copy">{error}</p>
          <button
            className="empty-reset-button"
            onClick={handleRetry}
            type="button"
          >
            Try again
          </button>
        </div>
      ) : loading ? (
        <div className="tract-grid figma-tract-grid" aria-busy="true" aria-label="Loading writings">
          {[1, 2, 3].map((item) => (
            <div className="tract-card figma-tract-card tract-card-text-only tract-card-skeleton" key={item}>
              <div className="tract-card-details figma-tract-card-details">
                <div className="skeleton-block skeleton-meta" />
                <div className="skeleton-block skeleton-title" />
                <div className="skeleton-block skeleton-line" />
              </div>
            </div>
          ))}
        </div>
      ) : visibleTracts.length === 0 ? (
        <div className="tract-empty-state">
          <p className="tract-empty-title">No matching writings found</p>
          <p className="tract-empty-copy">
            {query
              ? "Try a different word or clear your search filter to see all writings."
              : "No writings are available in this category yet. Show all writings to keep reading."}
          </p>
          {(query || writingFilter !== "all") && (
            <button
              className="empty-reset-button"
              onClick={() => {
                setWritingFilter("all");
                if (query) updateSearch("");
              }}
              type="button"
            >
              Show all writings
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="tract-grid figma-tract-grid">
            {visibleTracts.map((tract, index) => (
              <TractCard
                key={tract.slug}
                tract={tract}
                eager={index < 3}
              />
            ))}
          </div>

          {variant === "archive" && (
            <nav className="pagination" aria-label="Tract pages">
              <span className="pagination-page-size">10 per page</span>
              <button
                className="pagination-wide"
                disabled={safePage <= 1}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                type="button"
              >
                <span aria-hidden="true">←</span> Previous
              </button>
              {Array.from({ length: totalPages }, (_, index) => index + 1).map(
                (pageNumber) => (
                  <button
                    aria-current={pageNumber === safePage ? "page" : undefined}
                    className={`pagination-page${pageNumber === safePage ? " is-current" : ""}`}
                    key={pageNumber}
                    onClick={() => setPage(pageNumber)}
                    type="button"
                  >
                    {pageNumber}
                  </button>
                ),
              )}
              <button
                className="pagination-wide"
                disabled={safePage >= totalPages}
                onClick={() =>
                  setPage((current) => Math.min(totalPages, current + 1))
                }
                type="button"
              >
                Next <span aria-hidden="true">→</span>
              </button>
            </nav>
          )}
        </>
      )}
      {variant === "home" && (
        <Link className="figma-view-all" href="/writings">
          View all writings <span aria-hidden="true">→</span>
        </Link>
      )}
    </section>
  );
}
