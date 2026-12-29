"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { KeyGate, useAdminKey } from "@/components/admin/admin-key";
import { AdminOverview } from "@/components/admin/admin-overview";
import {
  type AdminSection,
  type DraftEntry,
  type FilterTab,
  autoExcerpt,
  blankEntry,
  toDraftEntry,
  todayIso,
} from "@/components/admin/admin-types";
import { SubscribersPanel } from "@/components/admin/subscribers-panel";
import { TractEditor } from "@/components/admin/tract-editor";
import { TractsList } from "@/components/admin/tracts-list";
import { API_BASE_URL } from "@/lib/api";
import { prepareImage } from "@/lib/prepare-image";
import {
  type SubscriberItem,
  type TractDetail,
  normalizeTagInput,
} from "@/lib/tracts";

function AdminNavIcon({ section }: { section: AdminSection }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {section === "overview" ? (
        <>
          <rect x="3" y="3" width="7" height="7" rx="1.5" />
          <rect x="14" y="3" width="7" height="7" rx="1.5" />
          <rect x="3" y="14" width="7" height="7" rx="1.5" />
          <rect x="14" y="14" width="7" height="7" rx="1.5" />
        </>
      ) : section === "tracts" ? (
        <>
          <path d="M6 3h9l4 4v14H6z" />
          <path d="M14 3v5h5M9 12h7M9 16h7" />
        </>
      ) : (
        <>
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m4 7 8 6 8-6" />
        </>
      )}
    </svg>
  );
}

export function TractsManager() {
  const { key, ready, setKey } = useAdminKey();
  const [section, setSection] = useState<AdminSection>("overview");
  const [filter, setFilter] = useState<FilterTab>("all");
  const [tracts, setTracts] = useState<TractDetail[]>([]);
  const [tractsAvailable, setTractsAvailable] = useState(false);
  const [tractsStale, setTractsStale] = useState(false);
  const [subscribers, setSubscribers] = useState<SubscriberItem[]>([]);
  const [subscribersAvailable, setSubscribersAvailable] = useState(false);
  const [subscribersStale, setSubscribersStale] = useState(false);
  const [loading, setLoading] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [refreshCount, setRefreshCount] = useState(0);
  const [authError, setAuthError] = useState<string | null>(null);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [banner, setBanner] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const [editing, setEditing] = useState<DraftEntry | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [previewMode, setPreviewMode] = useState(false);
  const [tagDraft, setTagDraft] = useState("");
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [busySubId, setBusySubId] = useState<number | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const loadData = useCallback(async (adminKey: string, isManual = false) => {
    setLoading(true);
    setBanner(null);
    setAuthError(null);
    setLockNotice(null);
    try {
      const [tractsResult, subsResult] = await Promise.allSettled([
        fetch(`${API_BASE_URL}/tracts/admin`, {
          headers: { "X-API-Key": adminKey },
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        }),
        fetch(`${API_BASE_URL}/subscribers/admin`, {
          headers: { "X-API-Key": adminKey },
          cache: "no-store",
          signal: AbortSignal.timeout(10000),
        }),
      ]);

      const tractsRes = tractsResult.status === "fulfilled" ? tractsResult.value : null;
      const subsRes = subsResult.status === "fulfilled" ? subsResult.value : null;

      if (
        tractsRes?.status === 401 ||
        tractsRes?.status === 403 ||
        subsRes?.status === 401 ||
        subsRes?.status === 403
      ) {
        setAuthError("Studio session expired or key is invalid.");
        setKey(null);
        return;
      }

      const errors: string[] = [];
      let tractsOk = false;
      let subsOk = false;

      if (tractsRes?.ok) {
        const tractsData: TractDetail[] = await tractsRes.json();
        setTracts(tractsData);
        setTractsAvailable(true);
        setTractsStale(false);
        tractsOk = true;
      } else {
        setTractsAvailable((prev) => {
          if (prev) setTractsStale(true);
          return prev;
        });
        errors.push(
          tractsRes
            ? `Could not load writings (${tractsRes.status}).`
            : "Could not reach the writings API.",
        );
      }

      if (subsRes?.ok) {
        const subsData: SubscriberItem[] = await subsRes.json();
        setSubscribers(subsData);
        setSubscribersAvailable(true);
        setSubscribersStale(false);
        subsOk = true;
      } else {
        setSubscribersAvailable((prev) => {
          if (prev) setSubscribersStale(true);
          return prev;
        });
        errors.push(
          subsRes
            ? `Could not load subscribers (${subsRes.status}).`
            : "Could not reach the subscribers API.",
        );
      }

      if (tractsOk || subsOk) {
        setLastUpdated(new Date());
        if (isManual) {
          setRefreshCount((n) => n + 1);
        }
      }
      if (errors.length > 0) {
        setBanner({ type: "error", text: `${errors.join(" ")} Refresh to try again.` });
      }
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to load studio data.",
      });
    } finally {
      setLoading(false);
    }
  }, [setKey]);

  useEffect(() => {
    if (!ready || !key) return;
    const timer = setTimeout(() => {
      void loadData(key);
    }, 0);
    return () => clearTimeout(timer);
  }, [ready, key, loadData]);

  useEffect(() => {
    if (!ready || !key || editing) return;
    function onKeyDown(event: KeyboardEvent) {
      if (!event.altKey || event.metaKey || event.ctrlKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      const lower = event.key.toLowerCase();
      if (lower === "n") {
        event.preventDefault();
        setSection("tracts");
        setBanner(null);
        setPreviewMode(false);
        setTagDraft("");
        setSlugLocked(false);
        setEditing(blankEntry());
      } else if (lower === "r" && !loading) {
        event.preventDefault();
        void loadData(key!, true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [ready, key, editing, loading, loadData]);

  const tractCounts = useMemo(
    () => ({
      all: tracts.length,
      published: tracts.filter((item) => item.status === "published").length,
      draft: tracts.filter((item) => item.status === "draft").length,
    }),
    [tracts],
  );

  const filteredTracts = useMemo(() => {
    if (filter === "all") return tracts;
    return tracts.filter((item) => item.status === filter);
  }, [tracts, filter]);

  if (!ready) {
    return (
      <main className="admin-gate-shell">
        <p className="tract-empty-copy">Loading studio…</p>
      </main>
    );
  }

  if (!key) {
    return (
      <KeyGate
        error={authError}
        notice={lockNotice}
        onSubmit={(nextKey) => {
          setAuthError(null);
          setLockNotice(null);
          setKey(nextKey);
        }}
      />
    );
  }

  function startNew() {
    setSection("tracts");
    setBanner(null);
    setPreviewMode(false);
    setTagDraft("");
    setSlugLocked(false);
    setEditing(blankEntry());
  }

  function startEdit(item: TractDetail) {
    setSection("tracts");
    setBanner(null);
    setPreviewMode(false);
    setTagDraft("");
    setSlugLocked(true);
    setEditing(toDraftEntry(item));
  }

  function addTagFromDraft(raw: string) {
    if (!editing) return;
    const parts = raw
      .split(",")
      .map(normalizeTagInput)
      .filter(Boolean);
    if (parts.length === 0) return;
    const merged = Array.from(new Set([...editing.tags, ...parts])).slice(0, 12);
    setEditing({ ...editing, tags: merged });
    setTagDraft("");
  }

  function removeTag(tag: string) {
    if (!editing) return;
    setEditing({
      ...editing,
      tags: editing.tags.filter((item) => item !== tag),
    });
  }

  async function uploadInlineImage(file: File): Promise<string> {
    if (!key) throw new Error("Sign in before uploading an image.");
    const formData = new FormData();
    formData.append("file", await prepareImage(file));
    const res = await fetch(`${API_BASE_URL}/tracts/admin/upload-image`, {
      method: "POST",
      headers: { "X-API-Key": key },
      body: formData,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || typeof data?.url !== "string") {
      throw new Error(data?.detail || "Image upload failed.");
    }
    return data.url;
  }

  async function handleImageUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !editing || !key) return;
    setUploadingImage(true);
    setBanner(null);
    try {
      const url = await uploadInlineImage(file);
      setEditing({
        ...editing,
        cover_image: url,
        cover_image_alt: editing.cover_image_alt || editing.title || "",
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Could not upload image.",
      });
    } finally {
      setUploadingImage(false);
      event.target.value = "";
    }
  }

  async function handleSave(targetStatus?: "draft" | "published") {
    if (!editing || !key || saving) return;
    setBanner(null);

    const cleanedBlocks = editing.blocks
      .map((b) => ({ type: b.type, text: b.text.trim() }))
      .filter((b) => b.text.length > 0);

    if (cleanedBlocks.some((block) => block.text.length > 20000)) {
      setBanner({ type: "error", text: "A formatted block is too long. Split it into smaller paragraphs before saving." });
      return;
    }
    if (!editing.title.trim()) {
      setBanner({ type: "error", text: "Please enter a title." });
      return;
    }
    if (!editing.slug.trim()) {
      setBanner({ type: "error", text: "Please enter a URL slug." });
      return;
    }
    if (cleanedBlocks.length === 0) {
      setBanner({
        type: "error",
        text: "Please write at least one paragraph before saving.",
      });
      return;
    }

    const finalExcerpt = editing.excerpt.trim() || autoExcerpt(cleanedBlocks);
    const finalStatus = targetStatus ?? editing.status;

    const payload = {
      title: editing.title.trim(),
      slug: editing.slug.trim(),
      author: editing.author.trim() || "Pastor Gideon",
      date: editing.date || todayIso(),
      excerpt: finalExcerpt,
      tags: editing.tags,
      blocks: cleanedBlocks,
      closing_note: editing.closing_note.trim() || null,
      cover_image: editing.cover_image || null,
      cover_image_alt: editing.cover_image_alt.trim() || null,
      status: finalStatus,
      writing_type: editing.writing_type,
      featured: editing.featured,
    };

    setSaving(true);
    try {
      const isUpdate = Boolean(editing.id);
      const url = isUpdate
        ? `${API_BASE_URL}/tracts/admin/${editing.id}`
        : `${API_BASE_URL}/tracts/admin`;
      const res = await fetch(url, {
        method: isUpdate ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": key,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const msg =
          typeof data?.detail === "string"
            ? data.detail
            : Array.isArray(data?.detail)
              ? data.detail[0]?.msg
              : "Could not save writing.";
        throw new Error(msg || "Save failed.");
      }

      const saved: TractDetail = data;
      setTracts((prev) => {
        const exists = prev.some((item) => item.id === saved.id);
        return exists
          ? prev.map((item) => (item.id === saved.id ? saved : item))
          : [saved, ...prev];
      });
      setEditing(toDraftEntry(saved));
      setSlugLocked(true);
      setBanner({
        type: "success",
        text:
          finalStatus === "published"
            ? "Writing published and live on EndtimeWitness."
            : "Draft saved.",
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Could not save writing.",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: TractDetail) {
    if (!key || deletingId !== null) return;
    setDeletingId(item.id);
    setBanner(null);

    try {
      const res = await fetch(`${API_BASE_URL}/tracts/admin/${item.id}`, {
        method: "DELETE",
        headers: { "X-API-Key": key },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw new Error("Could not delete writing.");
      setTracts((prev) => prev.filter((row) => row.id !== item.id));
      if (editing?.id === item.id) setEditing(null);
      setBanner({ type: "success", text: `Deleted “${item.title}”.` });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Delete failed.",
      });
    } finally {
      setDeletingId(null);
    }
  }

  async function handleToggleSubscriber(sub: SubscriberItem) {
    if (!key || busySubId !== null) return;
    const nextActive = !sub.active;
    setBusySubId(sub.id);
    setBanner(null);
    try {
      const res = await fetch(`${API_BASE_URL}/subscribers/admin/${sub.id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "X-API-Key": key,
        },
        body: JSON.stringify({ active: nextActive }),
        signal: AbortSignal.timeout(10000),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.detail || "Could not update subscriber status.");
      }
      const updated: SubscriberItem = data;
      setSubscribers((prev) => prev.map((row) => (row.id === updated.id ? updated : row)));
      setBanner({
        type: "success",
        text: nextActive
          ? `Reactivated ${updated.email}.`
          : `Unsubscribed ${updated.email}.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Could not update subscriber.",
      });
    } finally {
      setBusySubId(null);
    }
  }

  async function handleDeleteSubscriber(sub: SubscriberItem) {
    if (!key || busySubId !== null) return;
    setBusySubId(sub.id);
    setBanner(null);

    try {
      const res = await fetch(`${API_BASE_URL}/subscribers/admin/${sub.id}`, {
        method: "DELETE",
        headers: { "X-API-Key": key },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) throw new Error("Could not remove subscriber.");
      setSubscribers((prev) => prev.filter((row) => row.id !== sub.id));
      setBanner({ type: "success", text: `Removed ${sub.email}.` });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Could not remove subscriber.",
      });
    } finally {
      setBusySubId(null);
    }
  }

  function confirmLeaveEditor() {
    if (!editing) return true;
    return window.confirm("You have an open writing. Leave without saving?");
  }

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div className="admin-topbar-left">
          <button
            aria-label="EndtimeWitness Studio overview"
            className="admin-brand-link"
            onClick={() => {
              if (!confirmLeaveEditor()) return;
              setSection("overview");
              setEditing(null);
              setBanner(null);
            }}
            type="button"
          >
            <Image alt="EndtimeWitness" height={42} src="/images/brand-horizontal-color.png" width={180} />
          </button>
          <span className="admin-badge">Studio</span>
        </div>

        <div className="admin-topbar-right">
          <Link
            className="admin-ghost-btn"
            href="/"
            rel="noopener noreferrer"
            target="_blank"
          >
            View site ↗
          </Link>
          <button
            className="admin-ghost-btn"
            onClick={() => {
              if (!confirmLeaveEditor()) return;
              setAuthError(null);
              setLockNotice("Session locked.");
              setKey(null);
            }}
            type="button"
          >
            Lock
          </button>
        </div>
      </header>

      <div className="admin-workspace">
        <aside className="admin-sidebar">
          <p className="admin-sidebar-label">Workspace</p>
          <nav aria-label="Admin sections">
            {([["overview", "Overview"], ["tracts", "Writings"], ["subscribers", "Subscribers"]] as const).map(([id, title]) => (
              <button
                key={id}
                type="button"
                className={`admin-side-link${section === id ? " is-active" : ""}`}
                aria-current={section === id ? "page" : undefined}
                onClick={() => {
                  if (id === section && !editing) return;
                  if (!confirmLeaveEditor()) return;
                  setSection(id);
                  setEditing(null);
                  setBanner(null);
                }}
              >
                <AdminNavIcon section={id} />
                {title}
              </button>
            ))}
          </nav>
        </aside>

        <main className="admin-main">
          {banner && (
            <div
              className={`admin-banner admin-banner-${banner.type}`}
              role={banner.type === "error" ? "alert" : "status"}
            >
              <span>{banner.text}</span>
              <div className="admin-banner-actions">
                {banner.type === "error" && (
                  <button
                    className="admin-banner-retry"
                    disabled={loading}
                    onClick={() => void loadData(key, true)}
                    type="button"
                  >
                    Retry
                  </button>
                )}
                <button
                  aria-label="Dismiss message"
                  className="admin-banner-close"
                  onClick={() => setBanner(null)}
                  type="button"
                >
                  ×
                </button>
              </div>
            </div>
          )}

          {section === "overview" ? (
            <AdminOverview
              tracts={tracts}
              tractsAvailable={tractsAvailable}
              tractsStale={tractsStale}
              subscribers={subscribers}
              subscribersAvailable={subscribersAvailable}
              subscribersStale={subscribersStale}
              loading={loading}
              lastUpdated={lastUpdated}
              refreshCount={refreshCount}
              onNavigate={(next, nextFilter) => {
                setSection(next);
                if (next === "tracts") {
                  setFilter(nextFilter ?? "all");
                }
                setEditing(null);
                setBanner(null);
              }}
              onEdit={startEdit}
              onNew={startNew}
              onRefresh={() => void loadData(key, true)}
            />
          ) : section === "subscribers" ? (
            <SubscribersPanel
              subscribers={subscribers}
              subscribersAvailable={subscribersAvailable}
              subscribersStale={subscribersStale}
              loading={loading}
              busySubId={busySubId}
              onRefresh={() => void loadData(key, true)}
              onToggleActive={handleToggleSubscriber}
              onDelete={handleDeleteSubscriber}
            />
          ) : editing ? (
            <TractEditor
              editing={editing}
              slugLocked={slugLocked}
              previewMode={previewMode}
              tagDraft={tagDraft}
              saving={saving}
              uploadingImage={uploadingImage}
              onChange={setEditing}
              onBack={() => {
                setEditing(null);
                setBanner(null);
              }}
              onTogglePreview={() => setPreviewMode((current) => !current)}
              onSave={handleSave}
              onTagDraftChange={setTagDraft}
              onAddTag={addTagFromDraft}
              onRemoveTag={removeTag}
              onCoverUpload={handleImageUpload}
            />
          ) : (
            <TractsList
              tracts={filteredTracts}
              tractsAvailable={tractsAvailable}
              tractsStale={tractsStale}
              counts={tractCounts}
              filter={filter}
              loading={loading}
              deletingId={deletingId}
              onFilterChange={setFilter}
              onRefresh={() => void loadData(key, true)}
              onNew={startNew}
              onEdit={startEdit}
              onDelete={handleDelete}
            />
          )}
        </main>
      </div>
    </div>
  );
}
