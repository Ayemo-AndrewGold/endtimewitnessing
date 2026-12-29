"use client";

import type { ChangeEvent } from "react";
import { TractCanvas } from "@/components/admin/tract-canvas";
import {
  type DraftEntry,
  autoExcerpt,
  slugify,
} from "@/components/admin/admin-types";
import { TractBody } from "@/components/tract-body";
import { resolveMediaUrl } from "@/lib/api";
import {
  computeReadingMinutesFromBlocks,
  countWords,
  formatReadTime,
  formatViewCount,
} from "@/lib/tracts";

export function TractEditor({
  editing,
  slugLocked,
  previewMode,
  tagDraft,
  saving,
  uploadingImage,
  onChange,
  onBack,
  onTogglePreview,
  onSave,
  onTagDraftChange,
  onAddTag,
  onRemoveTag,
  onCoverUpload,
  onUploadInlineImage,
}: {
  editing: DraftEntry;
  slugLocked: boolean;
  previewMode: boolean;
  tagDraft: string;
  saving: boolean;
  uploadingImage: boolean;
  onChange: (next: DraftEntry) => void;
  onBack: () => void;
  onTogglePreview: () => void;
  onSave: (targetStatus?: "draft" | "published") => void;
  onTagDraftChange: (value: string) => void;
  onAddTag: (raw: string) => void;
  onRemoveTag: (tag: string) => void;
  onCoverUpload: (event: ChangeEvent<HTMLInputElement>) => void;
  onUploadInlineImage: (file: File) => Promise<string>;
}) {
  return (
    <section className="admin-editor-shell">
      <div className="admin-editor-bar">
        <button
          className="reading-back-link"
          onClick={onBack}
          type="button"
        >
          ← Back to all tracts
        </button>

        <div className="admin-editor-stats">
          <span>{countWords(editing.blocks)} words</span>
          <span aria-hidden="true">·</span>
          <span>
            {formatReadTime(computeReadingMinutesFromBlocks(editing.blocks))}
          </span>
        </div>

        <div className="admin-editor-actions">
          <button
            className="admin-ghost-btn"
            onClick={onTogglePreview}
            type="button"
          >
            {previewMode ? "Back to editor" : "Preview"}
          </button>
          <button
            className="admin-secondary-btn"
            disabled={saving}
            onClick={() => onSave("draft")}
            type="button"
          >
            {saving ? "Saving…" : "Save draft"}
          </button>
          <button
            className="admin-primary-btn"
            disabled={saving}
            onClick={() => onSave("published")}
            type="button"
          >
            {saving
              ? "Publishing…"
              : editing.status === "published"
                ? "Update live"
                : "Publish"}
          </button>
        </div>
      </div>

      {previewMode ? (
        <div className="admin-preview-card">
          <div className="article-meta-bar">
            <span>
              {formatReadTime(
                computeReadingMinutesFromBlocks(editing.blocks),
              )}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatViewCount(editing.views ?? 0)}</span>
          </div>
          <h1 className="article-title">
            {editing.title || "Untitled tract"}
          </h1>
          {editing.excerpt && (
            <p className="article-dek">{editing.excerpt}</p>
          )}
          {editing.tags.length > 0 && (
            <div className="article-tags">
              {editing.tags.map((tag) => (
                <span className="tag-pill tag-pill-article" key={tag}>
                  #{tag}
                </span>
              ))}
            </div>
          )}
          {editing.cover_image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              alt={editing.cover_image_alt || editing.title}
              className="article-feature-image"
              src={resolveMediaUrl(editing.cover_image) || ""}
            />
          )}
          <TractBody
            blocks={editing.blocks}
            closingNote={editing.closing_note}
          />
        </div>
      ) : (
        <div className="admin-editor-grid">
          <div className="admin-editor-main">
            <label className="admin-field">
              <span className="admin-label">Title</span>
              <input
                className="admin-input admin-input-title"
                onChange={(event) => {
                  const title = event.target.value;
                  onChange({
                    ...editing,
                    title,
                    slug: slugLocked ? editing.slug : slugify(title),
                  });
                }}
                placeholder="Give your writeup a clear title"
                type="text"
                value={editing.title}
              />
            </label>

            <label className="admin-field">
              <span className="admin-label-row">
                <span className="admin-label">Short summary (excerpt)</span>
                <button
                  className="admin-inline-link"
                  onClick={() =>
                    onChange({
                      ...editing,
                      excerpt: autoExcerpt(editing.blocks),
                    })
                  }
                  type="button"
                >
                  Auto-fill from body
                </button>
              </span>
              <textarea
                className="admin-textarea"
                onChange={(event) =>
                  onChange({ ...editing, excerpt: event.target.value })
                }
                placeholder="A one- or two-sentence invitation shown on the card and header…"
                rows={2}
                value={editing.excerpt}
              />
            </label>

            <TractCanvas
              blocks={editing.blocks}
              onUploadImage={onUploadInlineImage}
              onChange={(nextBlocks) =>
                onChange({ ...editing, blocks: nextBlocks })
              }
            />

            <label className="admin-field">
              <span className="admin-label">
                Closing reflection (optional)
              </span>
              <input
                className="admin-input"
                onChange={(event) =>
                  onChange({
                    ...editing,
                    closing_note: event.target.value,
                  })
                }
                placeholder="e.g. Take a quiet moment today. What is God speaking to you?"
                type="text"
                value={editing.closing_note}
              />
            </label>
          </div>

          <aside className="admin-editor-sidebar">
            <div className="admin-sidebar-card">
              <h2 className="admin-sidebar-heading">Details</h2>

              <label className="admin-field">
                <span className="admin-label">URL slug</span>
                <input
                  className="admin-input"
                  disabled={slugLocked}
                  onChange={(event) =>
                    onChange({
                      ...editing,
                      slug: slugify(event.target.value),
                    })
                  }
                  placeholder="auto-generated-from-title"
                  type="text"
                  value={editing.slug}
                />
              </label>

              <label className="admin-field">
                <span className="admin-label">Writing type</span>
                <select
                  className="admin-input"
                  onChange={(event) =>
                    onChange({
                      ...editing,
                      writing_type: event.target.value as DraftEntry["writing_type"],
                    })
                  }
                  value={editing.writing_type}
                >
                  <option value="reflection">Reflection</option>
                  <option value="biblical-tract">Biblical tract</option>
                </select>
              </label>

              <label className="admin-field">
                <span className="admin-label">Author</span>
                <input
                  className="admin-input"
                  onChange={(event) =>
                    onChange({ ...editing, author: event.target.value })
                  }
                  type="text"
                  value={editing.author}
                />
              </label>

              <label className="admin-field">
                <span className="admin-label">Date</span>
                <input
                  className="admin-input"
                  onChange={(event) =>
                    onChange({ ...editing, date: event.target.value })
                  }
                  type="date"
                  value={editing.date}
                />
              </label>

              <label className="admin-checkbox-row">
                <input
                  checked={editing.featured}
                  onChange={(event) =>
                    onChange({
                      ...editing,
                      featured: event.target.checked,
                    })
                  }
                  type="checkbox"
                />
                <span>Feature at the top of the list</span>
              </label>
            </div>

            <div className="admin-sidebar-card">
              <h2 className="admin-sidebar-heading">#Tags</h2>
              <div className="admin-tag-input-row">
                <input
                  className="admin-input"
                  onChange={(event) => onTagDraftChange(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === ",") {
                      event.preventDefault();
                      onAddTag(tagDraft);
                    }
                  }}
                  placeholder="faith, prayer, grace"
                  type="text"
                  value={tagDraft}
                />
                <button
                  className="admin-secondary-btn"
                  onClick={() => onAddTag(tagDraft)}
                  type="button"
                >
                  Add
                </button>
              </div>
              {editing.tags.length > 0 && (
                <div className="admin-tag-list">
                  {editing.tags.map((tag) => (
                    <span className="tag-pill" key={tag}>
                      #{tag}
                      <button
                        aria-label={`Remove #${tag}`}
                        className="admin-tag-remove"
                        onClick={() => onRemoveTag(tag)}
                        type="button"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="admin-sidebar-card">
              <h2 className="admin-sidebar-heading">
                Cover image (optional)
              </h2>
              <p className="canvas-hint">
                Leave empty for a clean typographic card.
              </p>

              {editing.cover_image ? (
                <div className="admin-cover-preview">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    alt={editing.cover_image_alt || "Cover preview"}
                    src={resolveMediaUrl(editing.cover_image) || ""}
                  />
                  <button
                    className="admin-ghost-btn"
                    onClick={() =>
                      onChange({
                        ...editing,
                        cover_image: null,
                        cover_image_alt: "",
                      })
                    }
                    type="button"
                  >
                    Remove image
                  </button>
                </div>
              ) : (
                <label className="admin-upload-box">
                  <input
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    disabled={uploadingImage}
                    onChange={onCoverUpload}
                    type="file"
                  />
                  <span>
                    {uploadingImage
                      ? "Preparing image…"
                      : "Upload image"}
                  </span>
                </label>
              )}
              {!editing.cover_image && (
                <p className="canvas-hint">
                  JPG, PNG, WebP or AVIF. Images are resized automatically before upload.
                </p>
              )}

              {editing.cover_image && (
                <label className="admin-field">
                  <span className="admin-label">Image description</span>
                  <input
                    className="admin-input"
                    onChange={(event) =>
                      onChange({
                        ...editing,
                        cover_image_alt: event.target.value,
                      })
                    }
                    placeholder="Short description for accessibility"
                    type="text"
                    value={editing.cover_image_alt}
                  />
                </label>
              )}
            </div>
          </aside>
        </div>
      )}
    </section>
  );
}
