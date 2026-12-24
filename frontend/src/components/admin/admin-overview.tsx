import type { SubscriberItem, TractDetail } from "@/lib/tracts";

export function AdminOverview({ tracts, tractsAvailable, subscribers, subscribersAvailable, loading, onNavigate, onNew, onRefresh }: {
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
  const popular = [...published].sort((a, b) => b.views - a.views).slice(0, 5);
  const recent = [...active].sort((a, b) => Date.parse(b.consent_at) - Date.parse(a.consent_at)).slice(0, 5);
  const formatDate = (date: string) => {
    const parsed = new Date(date);
    return Number.isNaN(parsed.getTime()) ? "Date unavailable" : parsed.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  };
  const metrics = [
    { label: "Tract views", value: tractsAvailable ? views.toLocaleString() : "Unavailable", note: "All time · published tracts" },
    { label: "Email subscribers", value: subscribersAvailable ? active.length.toLocaleString() : "Unavailable", note: "Active with consent" },
    { label: "Published tracts", value: tractsAvailable ? published.length.toLocaleString() : "Unavailable", note: "Currently live" },
    { label: "Drafts", value: tractsAvailable ? drafts.length.toLocaleString() : "Unavailable", note: "Not published" },
  ];
  return <section className="admin-overview" aria-labelledby="overview-title">
    <div className="overview-heading">
      <div><p className="overview-kicker">EndtimeWitness admin</p><h1 id="overview-title">Overview</h1>
        <p>Monitor your writing and subscriber activity.</p></div>
      <div className="overview-actions">
        <button className="admin-ghost-btn" type="button" disabled={loading} onClick={onRefresh}>{loading ? "Refreshing…" : "Refresh"}</button>
        <button className="admin-primary-btn" type="button" onClick={onNew}>New tract</button>
      </div>
    </div>
    <div className="overview-metrics" aria-busy={loading}>
      {metrics.map((metric) => <article className="overview-metric" key={metric.label}>
        <h2>{metric.label}</h2><strong>{loading ? "…" : metric.value}</strong><p>{metric.note}</p>
      </article>)}
    </div>
    <div className="overview-grid">
      <section className="overview-card">
        <div className="overview-card-heading"><div><h2>Most viewed tracts</h2><p>All time view counts</p></div>
          <button type="button" onClick={() => onNavigate("tracts")}>All tracts →</button></div>
        {!tractsAvailable ? <p className="overview-empty">Tract data is unavailable. Refresh to try again.</p> :
          popular.length ? <ol className="overview-ranking">{popular.map((tract) => <li key={tract.id}>
          <div><span>{tract.title}</span><strong>{tract.views.toLocaleString()}</strong></div>
          <div className="overview-bar" aria-hidden="true"><span style={{ width: `${popular[0].views ? tract.views / popular[0].views * 100 : 0}%` }} /></div>
        </li>)}</ol> : <p className="overview-empty">No published tracts yet.</p>}
        <p className="overview-footnote">Views count page opens. They do not identify individual readers or confirm a completed read.</p>
      </section>
      <section className="overview-card">
        <div className="overview-card-heading"><div><h2>Recent subscribers</h2><p>Latest consent dates</p></div>
          <button type="button" onClick={() => onNavigate("subscribers")}>All subscribers →</button></div>
        {!subscribersAvailable ? <p className="overview-empty">Subscriber data is unavailable. Refresh to try again.</p> :
          recent.length ? <ul className="overview-subs">{recent.map((sub) => <li key={sub.id}><span>{sub.email}</span><time dateTime={sub.consent_at}>{formatDate(sub.consent_at)}</time></li>)}</ul> :
          <p className="overview-empty">No active subscribers yet.</p>}
      </section>
    </div>
    <section className="overview-card overview-plans">
      <h2>Site visits and email notifications </h2>
      <p>Features coming soon</p>
      
    </section>
  </section>;
}
