"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { SubscriberItem } from "@/lib/tracts";

type SubFilter = "all" | "active" | "unsubscribed";

function formatSubDate(iso: string) {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Date unavailable";
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function SubscribersPanel({
  subscribers,
  subscribersAvailable,
  subscribersStale,
  loading,
  busySubId,
  onRefresh,
  onToggleActive,
  onDelete,
}: {
  subscribers: SubscriberItem[];
  subscribersAvailable: boolean;
  subscribersStale: boolean;
  loading: boolean;
  busySubId: number | null;
  onRefresh: () => void;
  onToggleActive: (sub: SubscriberItem) => void;
  onDelete: (sub: SubscriberItem) => void;
}) {
  const [filter, setFilter] = useState<SubFilter>("all");
  const [query, setQuery] = useState("");
  const [confirmRemoveId, setConfirmRemoveId] = useState<number | null>(null);
  const [thumb, setThumb] = useState<{ left: number; width: number } | null>(null);

  const segmentedRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Record<SubFilter, HTMLButtonElement | null>>({
    all: null,
    active: null,
    unsubscribed: null,
  });

  const counts = useMemo(
    () => ({
      all: subscribers.length,
      active: subscribers.filter((sub) => sub.active).length,
      unsubscribed: subscribers.filter((sub) => !sub.active).length,
    }),
    [subscribers],
  );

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
  }, [filter, counts.all, counts.active, counts.unsubscribed]);

  useEffect(() => {
    if (confirmRemoveId === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setConfirmRemoveId(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmRemoveId]);

  const visibleSubs = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    return subscribers
      .filter((sub) => {
        if (filter === "active" && !sub.active) return false;
        if (filter === "unsubscribed" && sub.active) return false;
        if (trimmed && !sub.email.toLowerCase().includes(trimmed)) return false;
        return true;
      })
      .sort(
        (a, b) =>
          (Date.parse(b.consent_at) || 0) - (Date.parse(a.consent_at) || 0),
      );
  }, [subscribers, filter, query]);

  const hasQuery = query.trim().length > 0;

  return (
    <section className="admin-panel admin-writings-canvas">
      <div className="admin-panel-header">
        <div>
          <div className="overview-card-title-row">
            <p className="overview-kicker">Audience</p>
            {subscribersStale && (
              <span className="overview-stale-badge">
                Showing cached subscribers
              </span>
            )}
          </div>
          <h1 className="admin-panel-title">Email Subscribers</h1>
          <p className="admin-panel-subtitle">
            Readers who subscribed to receive new EndtimeWitness writings by email.
          </p>
        </div>
        <button
          className="admin-studio-btn"
          disabled={loading}
          onClick={onRefresh}
          type="button"
        >
          <svg
            aria-hidden="true"
            className={loading ? "overview-spin" : undefined}
            fill="none"
            height="15"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
            width="15"
          >
            <path d="M21 12a9 9 0 1 1-2.64-6.36" />
            <path d="M21 3v6h-6" />
          </svg>
          {loading ? "Refreshing…" : "Refresh"}
        </button>
      </div>

      <div className="admin-list-toolbar">
        <div
          aria-label="Filter subscribers"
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
          {(
            [
              { id: "all", label: "All" },
              { id: "active", label: "Active" },
              { id: "unsubscribed", label: "Unsubscribed" },
            ] as const
          ).map((tab) => (
            <button
              aria-pressed={filter === tab.id}
              className={`admin-segmented-btn${filter === tab.id ? " is-active" : ""}${!thumb && filter === tab.id ? " is-static-active" : ""}`}
              key={tab.id}
              onClick={() => setFilter(tab.id)}
              ref={(el) => {
                tabRefs.current[tab.id] = el;
              }}
              type="button"
            >
              {tab.label}
              {subscribersAvailable && (
                <span className="admin-tab-count">{counts[tab.id]}</span>
              )}
            </button>
          ))}
        </div>

        <div className="admin-list-controls">
          <input
            aria-label="Search subscribers by email"
            className="admin-list-search"
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by email…"
            type="search"
            value={query}
          />
        </div>
      </div>

      {loading && !subscribersAvailable ? (
        <div
          aria-label="Loading subscribers"
          className="admin-sub-list"
          role="status"
        >
          {Array.from({ length: 4 }).map((_, idx) => (
            <div className="admin-sub-skeleton-row" key={idx} />
          ))}
        </div>
      ) : !subscribersAvailable ? (
        <div className="tract-empty-state" role="alert">
          <p className="tract-empty-title">Unable to load subscribers</p>
          <p className="tract-empty-copy">
            We couldn&apos;t load subscriber data right now. Please try again.
          </p>
          <button
            className="admin-secondary-btn"
            onClick={onRefresh}
            type="button"
          >
            Retry
          </button>
        </div>
      ) : visibleSubs.length === 0 ? (
        <div className="tract-empty-state">
          <p className="tract-empty-title">
            {hasQuery
              ? `No subscribers match “${query.trim()}”`
              : filter === "active"
                ? "No active subscribers"
                : filter === "unsubscribed"
                  ? "No unsubscribed readers"
                  : "No subscribers yet"}
          </p>
          <p className="tract-empty-copy">
            {hasQuery
              ? "Try a different email address or clear the search filter."
              : filter !== "all"
                ? "Switch back to All to see the full list."
                : "When readers subscribe from the footer, they will appear here."}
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
              onClick={() => setFilter("all")}
              type="button"
            >
              Show all subscribers
            </button>
          ) : null}
        </div>
      ) : (
        <ul className="admin-sub-list">
          {visibleSubs.map((sub) => {
            const isBusy = busySubId === sub.id;
            const isConfirming = confirmRemoveId === sub.id;
            const dateLabel =
              sub.active || !sub.unsubscribed_at
                ? `Subscribed ${formatSubDate(sub.consent_at)}`
                : `Left ${formatSubDate(sub.unsubscribed_at)}`;

            return (
              <li
                aria-busy={isBusy || undefined}
                className="admin-sub-row"
                key={sub.id}
              >
                <div className="admin-sub-identity">
                  <span
                    aria-hidden="true"
                    className={`overview-sub-avatar${sub.active ? "" : " is-muted"}`}
                  >
                    {sub.email.charAt(0).toUpperCase()}
                  </span>
                  <div className="admin-sub-text">
                    <span className="admin-sub-email" title={sub.email}>
                      {sub.email}
                    </span>
                    <div className="admin-sub-meta">
                      <span
                        className={`status-pill ${sub.active ? "status-published" : "status-draft"}`}
                      >
                        {sub.active ? "Active" : "Unsubscribed"}
                      </span>
                      <span className="overview-sub-date">{dateLabel}</span>
                    </div>
                  </div>
                </div>

                <div className="admin-list-actions">
                  {isConfirming ? (
                    <>
                      <button
                        aria-label={`Confirm remove ${sub.email}`}
                        className="admin-confirm-delete-btn"
                        disabled={isBusy}
                        onClick={() => {
                          setConfirmRemoveId(null);
                          onDelete(sub);
                        }}
                        type="button"
                      >
                        {isBusy ? "Removing…" : "Confirm remove"}
                      </button>
                      <button
                        className="admin-ghost-btn"
                        disabled={isBusy}
                        onClick={() => setConfirmRemoveId(null)}
                        type="button"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        aria-label={`${sub.active ? "Unsubscribe" : "Reactivate"} ${sub.email}`}
                        className="admin-secondary-btn"
                        disabled={isBusy}
                        onClick={() => onToggleActive(sub)}
                        type="button"
                      >
                        {isBusy
                          ? "Updating…"
                          : sub.active
                            ? "Unsubscribe"
                            : "Reactivate"}
                      </button>
                      <button
                        aria-label={`Remove ${sub.email}`}
                        className="admin-ghost-btn admin-danger-text"
                        disabled={isBusy}
                        onClick={() => setConfirmRemoveId(sub.id)}
                        type="button"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <div className="admin-sub-footer">
        <p className="overview-footnote">
          Only active readers with recorded consent receive email updates.
        </p>
        <p className="overview-shortcuts">
          Shortcuts: <kbd>Alt</kbd>+<kbd>N</kbd> new writing · <kbd>Alt</kbd>+<kbd>R</kbd> refresh
        </p>
      </div>
    </section>
  );
}
