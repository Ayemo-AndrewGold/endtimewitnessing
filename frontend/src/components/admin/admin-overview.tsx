import type { SubscriberItem, TractDetail } from "@/lib/tracts";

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

export function AdminOverview({
  tracts,
  tractsAvailable,
  subscribers,
  subscribersAvailable,
  loading,
  onNavigate,
  onNew,
  onRefresh,
}: {
  tracts: TractDetail[];
  tractsAvailable: boolean;
  subscribers: SubscriberItem[];
  subscribersAvailable: boolean;
  loading: boolean;
  onNavigate: (section: "tracts" | "subscribers") => void;
  onNew: () => void;
  onRefresh: () => void;
}) {
  const published = tracts.filter((tract) => tract.status === "published");
  const drafts = tracts.filter((tract) => tract.status === "draft");
  const views = published.reduce((sum, tract) => sum + (tract.views || 0), 0);
  const active = subscribers.filter((sub) => sub.active && sub.consent_given);
  const popular = [...published].sort((a, b) => b.views - a.views).slice(0, 6);
  const recent = [...active]
    .sort((a, b) => Date.parse(b.consent_at) - Date.parse(a.consent_at))
    .slice(0, 6);

  const formatDate = (date: string) => {
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime())
      ? "Date unavailable"
      : parsed.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
          year: "numeric",
        });
  };

  const metrics: {
    id: "views" | "subs" | "published" | "drafts";
    label: string;
    value: string;
    note: string;
    badge?: string;
  }[] = [
    {
      id: "views",
      label: "Total views",
      value: tractsAvailable ? views.toLocaleString() : "—",
      note: "All time · published writings",
      badge: tractsAvailable && views > 0 ? "Live" : undefined,
    },
    {
      id: "subs",
      label: "Email subscribers",
      value: subscribersAvailable ? active.length.toLocaleString() : "—",
      note: "Active with consent · privacy-first",
      badge: subscribersAvailable && active.length > 0 ? "Active" : undefined,
    },
    {
      id: "published",
      label: "Published writings",
      value: tractsAvailable ? published.length.toLocaleString() : "—",
      note: "Currently live on EndtimeWitness",
    },
    {
      id: "drafts",
      label: "Drafts",
      value: tractsAvailable ? drafts.length.toLocaleString() : "—",
      note: "Saved in progress",
    },
  ];

  return (
    <section className="admin-overview" aria-labelledby="overview-title">
      <div className="overview-heading">
        <div>
          <p className="overview-kicker">Studio Overview</p>
          <h1 id="overview-title">Overview</h1>
          <p>
            Track published writings, reader views, and subscriber activity across EndtimeWitness.
          </p>
        </div>
        <div className="overview-actions">
          <button
            className="admin-studio-btn"
            disabled={loading}
            onClick={onRefresh}
            type="button"
          >
            <svg
              aria-hidden="true"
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
          <article className="overview-metric" key={metric.id}>
            <div className="overview-metric-top">
              <h2>{metric.label}</h2>
              <MetricIcon id={metric.id} />
            </div>
            <div className="overview-metric-value-row">
              <strong>{loading ? "…" : metric.value}</strong>
              {metric.badge && !loading && (
                <span className="overview-metric-badge">{metric.badge}</span>
              )}
            </div>
            <p>{metric.note}</p>
          </article>
        ))}
      </div>

      <div className="overview-grid">
        <section className="overview-card">
          <div className="overview-card-heading">
            <div>
              <h2>Most viewed writings</h2>
              <p>All-time page opens for published pieces.</p>
            </div>
            <button onClick={() => onNavigate("tracts")} type="button">
              All writings →
            </button>
          </div>
          {!tractsAvailable ? (
            <p className="overview-empty">
              Writing data is unavailable. Refresh to try again.
            </p>
          ) : popular.length ? (
            <ol className="overview-ranking">
              {popular.map((tract) => (
                <li key={tract.id}>
                  <div>
                    <span>{tract.title}</span>
                    <strong>{tract.views.toLocaleString()}</strong>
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
                </li>
              ))}
            </ol>
          ) : (
            <p className="overview-empty">No published writings yet.</p>
          )}
          <p className="overview-footnote">
            Views count page opens. They do not identify individual readers.
          </p>
        </section>

        <section className="overview-card">
          <div className="overview-card-heading">
            <div>
              <h2>Recent subscribers</h2>
              <p>Latest readers who opted in to email updates.</p>
            </div>
            <button onClick={() => onNavigate("subscribers")} type="button">
              All subscribers →
            </button>
          </div>
          {!subscribersAvailable ? (
            <p className="overview-empty">
              Subscriber data is unavailable. Refresh to try again.
            </p>
          ) : recent.length ? (
            <ul className="overview-subs">
              {recent.map((sub) => (
                <li key={sub.id}>
                  <span>{sub.email}</span>
                  <time dateTime={sub.consent_at}>
                    {formatDate(sub.consent_at)}
                  </time>
                </li>
              ))}
            </ul>
          ) : (
            <p className="overview-empty">No active subscribers yet.</p>
          )}
        </section>
      </div>
    </section>
  );
}
