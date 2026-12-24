"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ReaderFeedback } from "@/components/reader-feedback";
import { ReadingProgress } from "@/components/reading-progress";
import { TractBody } from "@/components/tract-body";
import { resolveMediaUrl } from "@/lib/api";
import { MediaImage } from "@/components/media-image";
import {
  type TractDetail,
  fetchTractBySlug,
  formatReadTime,
  formatTractDate,
  formatViewCount,
  recordTractView,
} from "@/lib/tracts";

export function TractReader({ slug }: { slug: string }) {
  const [tract, setTract] = useState<TractDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setError(null);

    fetchTractBySlug(slug)
      .then((data) => {
        if (!active) return;
        if (!data) {
          setNotFound(true);
          return;
        }
        setTract(data);

        // Deduplicate view increments per browser session
        const storageKey = `gw-viewed:${slug}`;
        try {
          if (!sessionStorage.getItem(storageKey)) {
            sessionStorage.setItem(storageKey, "1");
            recordTractView(slug).then((updatedViews) => {
              if (!active || updatedViews === null) return;
              setTract((prev) => (prev ? { ...prev, views: updatedViews } : prev));
            });
          }
        } catch {
          recordTractView(slug).then((updatedViews) => {
            if (!active || updatedViews === null) return;
            setTract((prev) => (prev ? { ...prev, views: updatedViews } : prev));
          });
        }
      })
      .catch(() => {
        if (!active) return;
        setError("Could not load this tract right now. Please try again.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <main className="reading-shell design-reading-shell" aria-busy="true">
        <div className="article-skeleton">
          <div className="skeleton-block skeleton-meta" />
          <div className="skeleton-block skeleton-article-title" />
          <div className="skeleton-block skeleton-line" />
          <div className="skeleton-block skeleton-article-image" />
        </div>
      </main>
    );
  }

  if (notFound) {
    return (
      <main className="reading-shell">
        <div className="tract-empty-state">
          <p className="tract-empty-title">Tract not found</p>
          <p className="tract-empty-copy">This writeup may have been moved or is still being prepared.</p>
          <Link className="empty-reset-button" href="/">Back to all tracts</Link>
        </div>
      </main>
    );
  }

  if (error || !tract) {
    return (
      <main className="reading-shell">
        <div className="tract-empty-state" role="alert">
          <p className="tract-empty-title">Unable to open tract</p>
          <p className="tract-empty-copy">{error || "Something went wrong."}</p>
          <Link className="empty-reset-button" href="/">Back to all tracts</Link>
        </div>
      </main>
    );
  }

  const imageUrl = resolveMediaUrl(tract.cover_image);
  const suggested = tract.suggested ?? [];
  const related = suggested[0];
  const articleCategory = tract.tags.some((tag) => /scripture|bible|biblical/i.test(tag))
    ? "Biblical tract"
    : "Reflection";

  return (
    <>
      <ReadingProgress />
      <main className="reading-shell design-reading-shell">
        <div className="reading-back-row">
          {/* <Link className="reading-back-link" href="/">
            <span aria-hidden="true">←</span> Reading library
          </Link> */}
        </div>

        <article className="design-reading-article">
          <header className="design-reading-heading">
            <p className="design-reading-meta">
              <span>{articleCategory}</span>
              <span className="design-reading-time">· &nbsp;{formatReadTime(tract.reading_minutes)}</span>
            </p>
            <h1>{tract.title}</h1>
            <p className="design-reading-summary">{tract.excerpt}</p>
            <div className="design-reading-publication">
              <span className="design-calendar-mark" aria-hidden="true">▦</span>
              <span>Published {formatTractDate(tract.date)}</span>
              <span className="design-meta-dot" aria-hidden="true" />
              <svg aria-hidden="true" fill="none" height="15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.7" viewBox="0 0 24 24" width="15">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>{formatViewCount(tract.views)}</span>
            </div>
          </header>

          {imageUrl && (
            <MediaImage alt={tract.cover_image_alt || tract.title} className="design-reading-image" src={imageUrl}
              sizes="(max-width: 680px) 100vw, 850px" loading="eager" hideOnError />
          )}

          <div className="design-reading-copy">
            <TractBody blocks={tract.blocks} closingNote={tract.closing_note} />
            <ReaderFeedback />
          </div>
        </article>

        {related && (
          <section className="design-related-reading" aria-labelledby="design-related-title">
            <h2 id="design-related-title">Related reading</h2>
            <Link className="design-related-card" href={`/tracts/${related.slug}`}>
              {resolveMediaUrl(related.cover_image) ? (
                <MediaImage alt="" className="design-related-image" src={resolveMediaUrl(related.cover_image) || ""} sizes="120px" />
              ) : (
                <span className="design-related-image design-related-image-empty" aria-hidden="true" />
              )}
              <span className="design-related-copy">
                <span className="design-related-meta">Reflection <span>· &nbsp;{formatReadTime(related.reading_minutes)}</span></span>
                <span className="design-related-title">{related.title}</span>
              </span>
              <span className="design-related-next">Read next <span aria-hidden="true">→</span></span>
            </Link>
          </section>
        )}
      </main>
    </>
  );
}
