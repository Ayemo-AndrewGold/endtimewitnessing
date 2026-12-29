"use client";

import Link from "next/link";
import { type KeyboardEvent as ReactKeyboardEvent, useEffect, useMemo, useRef, useState } from "react";
import type { FilterTab } from "@/components/admin/admin-types";
import {
  type TractDetail,
  formatReadTime,
  formatTractDate,
  formatViewCount,
  resolveWritingType,
} from "@/lib/tracts";

type SortMode = "newest" | "views" | "title";

const SORT_OPTIONS: { id: SortMode; label: string }[] = [
  { id: "newest", label: "Newest" },
  { id: "views", label: "Most viewed" },
  { id: "title", label: "Title A–Z" },
];

const MAX_INLINE_TAGS = 4;

export function TractsList({
  tracts,
  tractsAvailable,
  tractsStale,
  counts,
  filter,
  loading,
  deletingId,
  onFilterChange,
  onRefresh,
  onNew,
  onEdit,
  onDelete,
}: {
  tracts: TractDetail[];
  tractsAvailable: boolean;
  tractsStale: boolean;
  counts: { all: number; published: number; draft: number };
  filter: FilterTab;
  loading: boolean;
  deletingId: number | null;
  onFilterChange: (next: FilterTab) => void;
  onRefresh: () => void;
  onNew: () => void;
  onEdit: (item: TractDetail) => void;
  onDelete: (item: TractDetail) => void;
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SortMode>("newest");
  const [sortOpen, setSortOpen] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null);

  const segmentedRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<FilterTab, HTMLButtonElement | null>>({
    all: null,
    published: null,
    draft: null,
  });
  const sortWrapRef = useRef<HTMLDivElement>(null);
  const sortOptionRefs = useRef<Record<SortMode, HTMLButtonElement | null>>({
    newest: null,
    views: null,
    title: null,
  });

  useEffect(() => {
    const container = segmentedRef.current;
    if (!container) return;
    function measure() {
      const activeBtn = tabRefs.current[filter];
      if (!activeBtn) return;
      setThumb({
        left: activeBtn.offsetLeft,
        width: activeBtn.offsetWidth,
      });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(container);
    return () => observer.disconnect();
  }, [filter, counts.all, counts.published, counts.draft]);

  useEffect(() => {
    if (!sortOpen) return;
    function onPointerDown(event: PointerEvent) {
      if (!sortWrapRef.current?.contains(event.target as Node)) {
        setSortOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setSortOpen(false);
    }
    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [sortOpen]);

  function onSortOptionKeyDown(
    index: number,
    event: ReactKeyboardEvent<HTMLButtonElement>,
  ) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const nextIdx =
        (index + (event.key === "ArrowDown" ? 1 : -1) + SORT_OPTIONS.length) %
        SORT_OPTIONS.length;
      const nextOpt = SORT_OPTIONS[nextIdx];
      sortOptionRefs.current[nextOpt.id]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      sortOptionRefs.current[SORT_OPTIONS[0].id]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      sortOptionRefs.current[SORT_OPTIONS[SORT_OPTIONS.length - 1].id]?.focus();
    }
  }

  const activeSortLabel =
    SORT_OPTIONS.find((opt) => opt.id === sort)?.label ?? "Newest";

  useEffect(() => {
    if (confirmDeleteId === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setConfirmDeleteId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmDeleteId]);

  const visibleTracts = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    const matched = trimmed
      ? tracts.filter(
          (item) =>
            item.title.toLowerCase().includes(trimmed) ||
            item.excerpt.toLowerCase().includes(trimmed) ||
            item.tags.some((tag) => tag.toLowerCase().includes(trimmed)),
        )
      : tracts;

    return [...matched].sort((a, b) => {
      if (sort === "views") return (b.views || 0) - (a.views || 0);
      if (sort === "title") return a.title.localeCompare(b.title);
      return (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0);
    });
  }, [tracts, query, sort]);

  const hasQuery = query.trim().length > 0;

  return (
    <section className="admin-panel admin-writings-canvas">
      <div className="admin-panel-header">
        <div>
          <div className="overview-card-title-row">
            <p className="overview-kicker">Content Library</p>
            {tractsStale && (
              <span className="overview-stale-badge">Showing cached writings</span>
            )}
          </div>
          <h1 className="admin-panel-title">Writings</h1>
          <p className="admin-panel-subtitle">
            Write, edit, and publish tracts and reflections for EndtimeWitness.
          </p>
        </div>
        <button className="admin-primary-btn" onClick={onNew} type="button">
          + New writing
        </button>
      </div>

      <div className="admin-list-toolbar">
        <div
          aria-label="Filter writings"
          className="admin-segmented admin-list-segmented"
          ref={segmentedRef}
          role="group"
        >
          {thumb && (
            <span
              aria-hidden="true"
              className="admin-segmented-thumb"
              style={{
                transform: `translateX(${thumb.left}px)`,
                width: `${thumb.width}px`,
              }}
            />
          )}
          {(["all", "published", "draft"] as FilterTab[]).map((tab) => (
            <button
              aria-pressed={filter === tab}
              className={`admin-segmented-btn${filter === tab ? " is-active" : ""}${!thumb && filter === tab ? " is-static-active" : ""}`}
              key={tab}
              onClick={() => onFilterChange(tab)}
              ref={(el) => {
                tabRefs.current[tab] = el;
              }}
              type="button"
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
              {tractsAvailable && (
                <span className="admin-tab-count">{counts[tab]}</span>
              )}
            </button>
          ))}
        </div>

        <div className="admin-list-controls">
          <input
            aria-label="Search writings"
            className="admin-list-search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search writings…"
            type="search"
            value={query}
          />
          <div className="admin-sort-dropdown" ref={sortWrapRef}>
            <button
              aria-expanded={sortOpen}
              aria-haspopup="listbox"
              aria-label={`Sort writings: ${activeSortLabel}`}
              className="admin-sort-trigger"
              onClick={() => setSortOpen((open) => !open)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  setSortOpen(true);
                  requestAnimationFrame(() => sortOptionRefs.current[sort]?.focus());
                }
              }}
              type="button"
            >
              <span>{activeSortLabel}</span>
              <svg
                aria-hidden="true"
                className={`admin-sort-chevron${sortOpen ? " is-open" : ""}`}
                fill="none"
                height="14"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                viewBox="0 0 24 24"
                width="14"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </button>

            {sortOpen && (
              <div
                aria-label="Sort writings"
                className="admin-sort-menu"
                role="listbox"
              >
                {SORT_OPTIONS.map((opt, idx) => {
                  const selected = sort === opt.id;
                  return (
                    <button
                      aria-selected={selected}
                      className={`admin-sort-option${selected ? " is-selected" : ""}`}
                      key={opt.id}
                      onClick={() => {
                        setSort(opt.id);
                        setSortOpen(false);
                      }}
                      onKeyDown={(event) => onSortOptionKeyDown(idx, event)}
                      ref={(el) => {
                        sortOptionRefs.current[opt.id] = el;
                      }}
                      role="option"
                      type="button"
                    >
                      <span>{opt.label}</span>
                      {selected && (
                        <svg
                          aria-hidden="true"
                          fill="none"
                          height="14"
                          stroke="currentColor"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="2.3"
                          viewBox="0 0 24 24"
                          width="14"
                        >
                          <path d="m5 12.5 4.5 4.5L19 7" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {loading && !tractsAvailable ? (
        <div
          aria-label="Loading writings"
          className="admin-list-skeleton"
          role="status"
        >
          {Array.from({ length: 4 }).map((_, idx) => (
            <div className="admin-list-skeleton-row" key={idx} />
          ))}
        </div>
      ) : !tractsAvailable ? (
        <div className="tract-empty-state" role="alert">
          <p className="tract-empty-title">Unable to load writings</p>
          <p className="tract-empty-copy">
            We couldn&apos;t load your writings right now. Please try again.
          </p>
          <button
            className="admin-secondary-btn"
            onClick={onRefresh}
            type="button"
          >
            Retry
          </button>
        </div>
      ) : visibleTracts.length === 0 ? (
        <div className="tract-empty-state">
          <p className="tract-empty-title">
            {hasQuery
              ? `No writings match “${query.trim()}”`
              : filter === "draft"
                ? "No drafts yet"
                : filter === "published"
                  ? "No published writings yet"
                  : "No writings yet"}
          </p>
          <p className="tract-empty-copy">
            {hasQuery
              ? "Try a different keyword or clear the search filter."
              : filter === "draft"
                ? "Start a new writing to save it as a draft."
                : filter === "published"
                  ? "Publish a draft to see it live on EndtimeWitness."
                  : "Start a new writing to publish it on EndtimeWitness."}
          </p>
          {hasQuery ? (
            <button
              className="admin-secondary-btn"
              onClick={() => setQuery("")}
              type="button"
            >
              Clear search
            </button>
          ) : filter !== "all" ? (
            <button
              className="admin-secondary-btn"
              onClick={() => onFilterChange("all")}
              type="button"
            >
              Show all writings
            </button>
          ) : (
            <button className="admin-primary-btn" onClick={onNew} type="button">
              + New writing
            </button>
          )}
        </div>
      ) : (
        <div className="admin-list">
          {visibleTracts.map((item) => {
            const isDeleting = deletingId === item.id;
            const isConfirming = confirmDeleteId === item.id;
            const extraTags = Math.max(0, item.tags.length - MAX_INLINE_TAGS);
            const shownTags = item.tags.slice(0, MAX_INLINE_TAGS);
            const typeLabel =
              resolveWritingType(item) === "biblical-tract"
                ? "Biblical tract"
                : "Reflection";

            return (
              <article
                aria-busy={isDeleting || undefined}
                className="admin-list-row"
                key={item.id}
              >
                <div className="admin-list-info">
                  <div className="admin-list-top">
                    <span className={`status-pill status-${item.status}`}>
                      {item.status}
                    </span>
                    {item.featured && (
                      <span className="status-pill status-featured">
                        Featured
                      </span>
                    )}
                    <span className="admin-list-type">{typeLabel}</span>
                    <span className="admin-list-meta">
                      {formatTractDate(item.date)} ·{" "}
                      {formatReadTime(item.reading_minutes)} ·{" "}
                      {formatViewCount(item.views)}
                    </span>
                  </div>
                  <h2 className="admin-list-title">
                    <button
                      className="admin-list-title-btn"
                      disabled={isDeleting}
                      onClick={() => onEdit(item)}
                      type="button"
                    >
                      {item.title}
                    </button>
                  </h2>
                  <p className="admin-list-excerpt">{item.excerpt}</p>
                  {shownTags.length > 0 && (
                    <div className="admin-list-tags">
                      {shownTags.map((tag) => (
                        <span className="tag-pill" key={tag}>
                          #{tag}
                        </span>
                      ))}
                      {extraTags > 0 && (
                        <span className="tag-pill tag-pill-muted">
                          +{extraTags} more
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="admin-list-actions">
                  {isConfirming ? (
                    <>
                      <button
                        aria-label={`Confirm delete ${item.title}`}
                        className="admin-confirm-delete-btn"
                        disabled={isDeleting}
                        onClick={() => {
                          setConfirmDeleteId(null);
                          onDelete(item);
                        }}
                        type="button"
                      >
                        {isDeleting ? "Deleting…" : "Confirm delete"}
                      </button>
                      <button
                        className="admin-ghost-btn"
                        disabled={isDeleting}
                        onClick={() => setConfirmDeleteId(null)}
                        type="button"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        aria-label={`Edit ${item.title}`}
                        className="admin-secondary-btn"
                        disabled={isDeleting}
                        onClick={() => onEdit(item)}
                        type="button"
                      >
                        Edit
                      </button>
                      {item.status === "published" && (
                        <Link
                          aria-label={`View ${item.title} in new tab`}
                          className="admin-ghost-btn"
                          href={`/tracts/${item.slug}`}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          View ↗
                        </Link>
                      )}
                      <button
                        aria-label={`Delete ${item.title}`}
                        className="admin-ghost-btn admin-danger-text"
                        disabled={isDeleting}
                        onClick={() => setConfirmDeleteId(item.id)}
                        type="button"
                      >
                        {isDeleting ? "Deleting…" : "Delete"}
                      </button>
                    </>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="overview-shortcuts">
        Shortcuts: <kbd>Alt</kbd>+<kbd>N</kbd> new writing · <kbd>Alt</kbd>+<kbd>R</kbd> refresh
      </p>
    </section>
  );
}
