import type { SubscriberItem } from "@/lib/tracts";

export function SubscribersPanel({
  subscribers,
  subscribersAvailable,
  loading,
  onRefresh,
  onToggleActive,
  onDelete,
}: {
  subscribers: SubscriberItem[];
  subscribersAvailable: boolean;
  loading: boolean;
  onRefresh: () => void;
  onToggleActive: (sub: SubscriberItem) => void;
  onDelete: (sub: SubscriberItem) => void;
}) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-header">
        <div>
          <h1 className="admin-panel-title">Email Subscribers</h1>
          <p className="admin-panel-subtitle">
            Readers who subscribed to receive new EndtimeWitness writings by email.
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
            When readers subscribe from the footer, they will appear here.
          </p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Email</th>
                <th>Status</th>
                <th>Subscribed</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {subscribers.map((sub) => (
                <tr key={sub.id}>
                  <td>{sub.email}</td>
                  <td>
                    <span
                      className={`status-pill ${sub.active ? "status-published" : "status-draft"}`}
                    >
                      {sub.active ? "Active" : "Unsubscribed"}
                    </span>
                  </td>
                  <td>
                    {sub.active || !sub.unsubscribed_at
                      ? new Date(sub.consent_at).toLocaleDateString()
                      : `Left ${new Date(sub.unsubscribed_at).toLocaleDateString()}`}
                  </td>
                  <td>
                    <div className="admin-list-actions">
                      <button
                        className="admin-ghost-btn"
                        onClick={() => onToggleActive(sub)}
                        type="button"
                      >
                        {sub.active ? "Unsubscribe" : "Reactivate"}
                      </button>
                      <button
                        className="admin-ghost-btn admin-danger-text"
                        onClick={() => onDelete(sub)}
                        type="button"
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
