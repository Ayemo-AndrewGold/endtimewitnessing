import type { SubscriberItem } from "@/lib/tracts";

export function SubscribersPanel({
  subscribers,
  subscribersAvailable,
  loading,
  onRefresh,
}: {
  subscribers: SubscriberItem[];
  subscribersAvailable: boolean;
  loading: boolean;
  onRefresh: () => void;
}) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-header">
        <div>
          <h1 className="admin-panel-title">Email Subscribers</h1>
          <p className="admin-panel-subtitle">
            Readers who consented to receive new EndtimeWitness tracts by email.
          </p>
        </div>
        <button
          className="admin-ghost-btn"
          onClick={onRefresh}
          type="button"
        >
          Refresh
        </button>
      </div>

      {!subscribersAvailable ? (
        <p className="overview-empty">
          {loading
            ? "Loading subscribers…"
            : "Subscriber data is unavailable. Refresh to try again."}
        </p>
      ) : subscribers.length === 0 ? (
        <div className="tract-empty-state">
          <p className="tract-empty-title">No subscribers yet</p>
          <p className="tract-empty-copy">
            When readers subscribe from the modal, they will appear here.
          </p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Consent</th>
                <th>Subscribed</th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((sub) => (
                <tr key={sub.id}>
                  <td>{sub.email}</td>
                  <td>
                    <span className="status-pill status-published">
                      Consented
                    </span>
                  </td>
                  <td>{new Date(sub.consent_at).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
