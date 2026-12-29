import Link from "next/link";
import type { FilterTab } from "@/components/admin/admin-types";
import {
  type TractDetail,
  formatReadTime,
  formatTractDate,
  formatViewCount,
} from "@/lib/tracts";

export function TractsList({
  tracts,
  filter,
  loading,
  onFilterChange,
  onNew,
  onEdit,
  onDelete,
}: {
  tracts: TractDetail[];
  filter: FilterTab;
  loading: boolean;
  onFilterChange: (next: FilterTab) => void;
  onNew: () => void;
  onEdit: (item: TractDetail) => void;
  onDelete: (item: TractDetail) => void;
}) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-header">
        <div>
          <p className="overview-kicker">Content Library</p>
          <h1 className="admin-panel-title">Writings</h1>
          <p className="admin-panel-subtitle">
            Write, edit, and publish tracts and reflections for EndtimeWitness.
          </p>
        </div>
        <button
          className="admin-primary-btn"
          onClick={onNew}
          type="button"
        >
          + New writing
        </button>
      </div>

      <div className="admin-segmented" role="group" aria-label="Filter writings">
        {(["all", "published", "draft"] as FilterTab[]).map((tab) => (
          <button
            aria-pressed={filter === tab}
            className={`admin-segmented-btn${filter === tab ? " is-active" : ""}`}
            key={tab}
            onClick={() => onFilterChange(tab)}
            type="button"
          >
            {tab.charAt(0).toUpperCase() + tab.slice(1)}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="tract-empty-copy">Loading tracts…</p>
      ) : tracts.length === 0 ? (
        <div className="tract-empty-state">
          <p className="tract-empty-title">No tracts here yet</p>
          <p className="tract-empty-copy">
            Start a new writeup to publish it on EndtimeWitness.
          </p>
          <button
            className="empty-reset-button"
            onClick={onNew}
            type="button"
          >
            + New tract
          </button>
        </div>
      ) : (
        <div className="admin-list">
          {tracts.map((item) => (
            <article className="admin-list-row" key={item.id}>
              <div className="admin-list-info">
                <div className="admin-list-top">
                  <span className={`status-pill status-${item.status}`}>
                    {item.status}
                  </span>
                  <span className="admin-list-meta">
                    {formatTractDate(item.date)} ·{" "}
                    {formatReadTime(item.reading_minutes)} ·{" "}
                    {formatViewCount(item.views)}
                  </span>
                </div>
                <h2 className="admin-list-title">{item.title}</h2>
                <p className="admin-list-excerpt">{item.excerpt}</p>
                {item.tags.length > 0 && (
                  <div className="admin-list-tags">
                    {item.tags.map((tag) => (
                      <span className="tag-pill" key={tag}>
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="admin-list-actions">
                <button
                  className="admin-secondary-btn"
                  onClick={() => onEdit(item)}
                  type="button"
                >
                  Edit
                </button>
                {item.status === "published" && (
                  <Link
                    className="admin-ghost-btn"
                    href={`/tracts/${item.slug}`}
                  >
                    View ↗
                  </Link>
                )}
                <button
                  className="admin-ghost-btn admin-danger-text"
                  onClick={() => onDelete(item)}
                  type="button"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
