"use client";

import { type KeyboardEvent, useRef, useState } from "react";
import type { FilterTab } from "@/components/admin/admin-types";
import type { SubscriberItem, TractDetail } from "@/lib/tracts";

type WritingTab = "popular" | "drafts";

function MetricIcon({ id }: { id: "views" | "subs" | "published" | "drafts" }) {
  return (
    <svg
      aria-hidden="true"
      className="overview-metric-icon"
      fill="none"
      height="18"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
      width="18"
    >
      {id === "views" ? (
        <>
          <path d="M2.5 12s3.5-6.5 9.5-6.5S21.5 12 21.5 12s-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
          <circle cx="12" cy="12" r="2.8" />
        </>
      ) : id === "subs" ? (
        <>
          <path d="M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20" />
          <circle cx="10" cy="8.5" r="3.2" />
          <path d="M20 20v-1.2a3 3 0 0 0-2.2-2.9" />
          <path d="M15.8 5.6a3 3 0 0 1 0 5.8" />
        </>
      ) : id === "published" ? (
        <>
          <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
          <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2Z" />
        </>
      ) : (
        <>
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </>
      )}
    </svg>
  );
}

function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <div aria-busy="true" aria-label="Loading" className="overview-skeleton-list">
      {Array.from({ length: count }).map((_, idx) => (
        <div className="overview-skeleton-row" key={idx} />
      ))}
    </div>
  );
}

export function AdminOverview({
  tracts,
  tractsAvailable,
  tractsStale,
  subscribers,
  subscribersAvailable,
  subscribersStale,
  loading,
  lastUpdated,
  refreshCount,
  onNavigate,
  onEdit,
  onNew,
  onRefresh,
}: {
  tracts: TractDetail[];
  tractsAvailable: boolean;
  tractsStale: boolean;
  subscribers: SubscriberItem[];
  subscribersAvailable: boolean;
  subscribersStale: boolean;
  loading: boolean;
  lastUpdated: Date | null;
  refreshCount: number;
  onNavigate: (section: "tracts" | "subscribers", filter?: FilterTab) => void;
  onEdit: (tract: TractDetail) => void;
  onNew: () => void;
  onRefresh: () => void;
}) {
  const [writingTab, setWritingTab] = useState<WritingTab>("popular");
  const tabRefs = useRef<Record<WritingTab, HTMLButtonElement | null>>({
    popular: null,
    drafts: null,
  });

  const published = tracts.filter((tract) => tract.status === "published");
  const drafts = tracts.filter((tract) => tract.status === "draft");
  const views = published.reduce((sum, tract) => sum + (tract.views || 0), 0);
  const active = subscribers.filter((sub) => sub.active && sub.consent_given);
  const popular = [...published].sort((a, b) => b.views - a.views).slice(0, 6);
  const draftList = [...drafts]
    .sort(
      (a, b) =>
        (Date.parse(b.updated_at || b.date) || 0) -
        (Date.parse(a.updated_at || a.date) || 0),
    )
    .slice(0, 6);
  const recent = [...active]
    .sort(
      (a, b) =>
        (Date.parse(b.consent_at) || 0) - (Date.parse(a.consent_at) || 0),
    )
    .slice(0, 6);

  const formatDate = (date: string) => {
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime())
      ? "Date unavailable"
      : parsed.toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
  };

  const formatUpdated = (date: Date) =>
    date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });

  function onTabKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next: WritingTab = writingTab === "popular" ? "drafts" : "popular";
    setWritingTab(next);
    tabRefs.current[next]?.focus();
  }

  const metrics: {
    id: "views" | "subs" | "published" | "drafts";
    label: string;
    available: boolean;
    value: string;
    note: string;
    badge?: string;
    onClick: () => void;
  }[] = [
    {
      id: "views",
      label: "Total views",
      available: tractsAvailable,
      value: tractsAvailable ? views.toLocaleString("en-US") : "—",
      note: "All time · published writings",
      onClick: () => onNavigate("tracts", "published"),
    },
    {
      id: "subs",
      label: "Email subscribers",
      available: subscribersAvailable,
      value: subscribersAvailable ? active.length.toLocaleString("en-US") : "—",
      note: "Active with consent · privacy-first",
      onClick: () => onNavigate("subscribers"),
    },
    {
      id: "published",
      label: "Published writings",
      available: tractsAvailable,
      value: tractsAvailable ? published.length.toLocaleString("en-US") : "—",
      note: "Currently live on EndtimeWitness",
      onClick: () => onNavigate("tracts", "published"),
    },
    {
      id: "drafts",
      label: "Drafts",
      available: tractsAvailable,
      value: tractsAvailable ? drafts.length.toLocaleString("en-US") : "—",
      note: "Saved in progress",
      badge: tractsAvailable && drafts.length > 0 ? "In progress" : undefined,
      onClick: () => onNavigate("tracts", "draft"),
    },
  ];

  return (
    <section className="admin-overview" aria-labelledby="overview-title">
      <div className="overview-heading">
        <div>
          <p className="overview-kicker">EndtimeWitness Studio</p>
          <h1 id="overview-title">Overview</h1>
          <p>
            Track published writings, reader views, and subscriber activity across EndtimeWitness.
          </p>
        </div>
        <div className="overview-actions">
          <span aria-live="polite" className="overview-updated">
            {lastUpdated
              ? refreshCount > 0
                ? `Updated ${formatUpdated(lastUpdated)} · refreshed`
                : `Updated ${formatUpdated(lastUpdated)}`
              : ""}
          </span>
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
          <button className="admin-primary-btn" onClick={onNew} type="button">
            + New writing
          </button>
        </div>
      </div>

      <hr className="overview-divider" />

      <div className="overview-metrics" aria-busy={loading}>
        {metrics.map((metric) => (
          <button
            className="overview-metric overview-metric-btn"
            key={metric.id}
            onClick={metric.onClick}
            type="button"
          >
            <div className="overview-metric-top">
              <span className="overview-metric-label">{metric.label}</span>
              <MetricIcon id={metric.id} />
            </div>
            <div className="overview-metric-value-row">
              <strong>{loading && !metric.available ? "…" : metric.value}</strong>
              {metric.badge && !loading && (
                <span className="overview-metric-badge overview-metric-badge-draft">
                  {metric.badge}
                </span>
              )}
            </div>
            <div className="overview-metric-footer">
              <p>{metric.note}</p>
              <span aria-hidden="true" className="overview-metric-arrow">
                →
              </span>
            </div>
          </button>
        ))}
      </div>

      <div className="overview-grid">
        <section className="overview-card">
          <div className="overview-card-heading">
            <div>
              <div className="overview-card-title-row">
                <h2>{writingTab === "popular" ? "Most viewed writings" : "Drafts in progress"}</h2>
                {tractsStale && (
                  <span className="overview-stale-badge">May be out of date</span>
                )}
              </div>
              <p>
                {writingTab === "popular"
                  ? "All-time page opens. Click any writing to edit."
                  : "Pick up where you left off."}
              </p>
            </div>
            <button
              onClick={() => onNavigate("tracts", writingTab === "drafts" ? "draft" : "all")}
              type="button"
            >
              {writingTab === "drafts" ? "All drafts →" : "All writings →"}
            </button>
          </div>

          <div aria-label="Writings view" className="overview-card-tabs" role="tablist">
            {(
              [
                { id: "popular", label: "Most viewed" },
                { id: "drafts", label: `Drafts${tractsAvailable ? ` (${drafts.length})` : ""}` },
              ] as const
            ).map((tab) => {
              const selected = writingTab === tab.id;
              return (
                <button
                  aria-controls={`overview-panel-${tab.id}`}
                  aria-selected={selected}
                  className={selected ? "is-active" : undefined}
                  id={`overview-tab-${tab.id}`}
                  key={tab.id}
                  onClick={() => setWritingTab(tab.id)}
                  onKeyDown={onTabKeyDown}
                  ref={(el) => {
                    tabRefs.current[tab.id] = el;
                  }}
                  role="tab"
                  tabIndex={selected ? 0 : -1}
                  type="button"
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div
            aria-labelledby={`overview-tab-${writingTab}`}
            id={`overview-panel-${writingTab}`}
            role="tabpanel"
          >
            {loading && !tractsAvailable ? (
              <SkeletonRows />
            ) : !tractsAvailable ? (
              <div className="overview-empty-row">
                <p className="overview-empty">Writing data is unavailable right now.</p>
                <button className="overview-retry-btn" onClick={onRefresh} type="button">
                  Retry
                </button>
              </div>
            ) : writingTab === "popular" ? (
              popular.length ? (
                <ol className="overview-ranking">
                  {popular.map((tract) => {
                    const label = tract.title || "Untitled writing";
                    return (
                      <li key={tract.id}>
                        <button
                          aria-label={`Edit ${label}`}
                          className="overview-rank-btn"
                          onClick={() => onEdit(tract)}
                          type="button"
                        >
                          <div className="overview-rank-top">
                            <span className="overview-rank-title" title={label}>
                              {label}
                            </span>
                            <span className="overview-rank-meta">
                              <span aria-hidden="true" className="overview-rank-edit">
                                Edit →
                              </span>
                              <strong>{tract.views.toLocaleString("en-US")}</strong>
                            </span>
                          </div>
                          <div className="overview-bar" aria-hidden="true">
                            <span
                              style={{
                                width: `${
                                  popular[0].views
                                    ? (tract.views / popular[0].views) * 100
                                    : 0
                                }%`,
                              }}
                            />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <div className="overview-empty-row">
                  <p className="overview-empty">No published writings yet.</p>
                  <button className="overview-empty-cta" onClick={onNew} type="button">
                    + New writing
                  </button>
                </div>
              )
            ) : draftList.length ? (
              <ul className="overview-ranking">
                {draftList.map((tract) => {
                  const label = tract.title || "Untitled writing";
                  return (
                    <li key={tract.id}>
                      <button
                        aria-label={`Edit draft ${label}`}
                        className="overview-rank-btn"
                        onClick={() => onEdit(tract)}
                        type="button"
                      >
                        <div className="overview-rank-top">
                          <span className="overview-rank-title" title={label}>
                            {label}
                          </span>
                          <span className="overview-rank-meta">
                            <span aria-hidden="true" className="overview-rank-edit">
                              Edit →
                            </span>
                            <span className="overview-sub-date">
                              {formatDate(tract.updated_at || tract.date)}
                            </span>
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="overview-empty-row">
                <p className="overview-empty">No drafts in progress.</p>
                <button className="overview-empty-cta" onClick={onNew} type="button">
                  + New writing
                </button>
              </div>
            )}
          </div>

          <p className="overview-footnote">
            Views count page opens. They do not identify individual readers.
          </p>
        </section>

        <section className="overview-card">
          <div className="overview-card-heading">
            <div>
              <div className="overview-card-title-row">
                <h2>Recent subscribers</h2>
                {subscribersStale && (
                  <span className="overview-stale-badge">May be out of date</span>
                )}
              </div>
              <p>Latest readers who opted in to email updates.</p>
            </div>
            <button onClick={() => onNavigate("subscribers")} type="button">
              All subscribers →
            </button>
          </div>
          {loading && !subscribersAvailable ? (
            <SkeletonRows />
          ) : !subscribersAvailable ? (
            <div className="overview-empty-row">
              <p className="overview-empty">Subscriber data is unavailable right now.</p>
              <button className="overview-retry-btn" onClick={onRefresh} type="button">
                Retry
              </button>
            </div>
          ) : recent.length ? (
            <ul className="overview-subs">
              {recent.map((sub) => (
                <li key={sub.id}>
                  <span aria-hidden="true" className="overview-sub-avatar">
                    {sub.email.charAt(0).toUpperCase()}
                  </span>
                  <span className="overview-sub-email" title={sub.email}>
                    {sub.email}
                  </span>
                  <time className="overview-sub-date" dateTime={sub.consent_at}>
                    {formatDate(sub.consent_at)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="overview-empty">No active subscribers yet.</p>
          )}
          <p className="overview-footnote">
            Only active readers with recorded consent receive email updates.
          </p>
        </section>
      </div>

      <p className="overview-shortcuts">
        Shortcuts: <kbd>Alt</kbd>+<kbd>N</kbd> new writing · <kbd>Alt</kbd>+<kbd>R</kbd> refresh
      </p>
    </section>
  );
}
