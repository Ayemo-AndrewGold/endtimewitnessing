"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { MediaImage } from "@/components/media-image";
import { ReaderFeedback } from "@/components/reader-feedback";
import { ReadingTools } from "@/components/reading-tools";
import { ScrollIndex } from "@/components/scroll-index";
import { TractBody } from "@/components/tract-body";
import { resolveMediaUrl } from "@/lib/api";
import { plainRichText } from "@/lib/rich-text";
import {
  type TractDetail,
  fetchTractBySlug,
  formatReadTime,
  formatTractDate,
  recordTractView,
  resolveWritingType,
} from "@/lib/tracts";

export function TractReader({ slug }: { slug: string }) {
  const [tract, setTract] = useState<TractDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    fetchTractBySlug(slug)
      .then((data) => {
        if (!active) return;
        if (!data) {
          setNotFound(true);
          return;
        }
        setTract(data);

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
        setError("We couldn't load this writing right now. Please try again.");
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
      <main className="reading-shell etw-reading-shell" aria-busy="true" id="main-content">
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
      <main className="reading-shell etw-reading-shell" id="main-content">
        <div className="tract-empty-state">
          <p className="tract-empty-title">Writing not found</p>
          <p className="tract-empty-copy">This piece may have been moved or is still being prepared.</p>
          <Link className="empty-reset-button" href="/writings">Back to all writings</Link>
        </div>
      </main>
    );
  }

  if (error || !tract) {
    return (
      <main className="reading-shell etw-reading-shell" id="main-content">
        <div className="tract-empty-state" role="alert">
          <p className="tract-empty-title">Unable to open writing</p>
          <p className="tract-empty-copy">{error || "Something went wrong."}</p>
          <Link className="empty-reset-button" href="/writings">Back to all writings</Link>
        </div>
      </main>
    );
  }

  const imageUrl = resolveMediaUrl(tract.cover_image);
  const suggested = tract.suggested ?? [];
  const related = suggested[0];
  const articleCategory =
    resolveWritingType(tract) === "biblical-tract" ? "Biblical tract" : "Reflection";
  const headings = tract.blocks.flatMap((block, index) =>
    block.type === "heading" && block.text?.trim()
      ? [{ id: `section-${index}`, text: plainRichText(block.text).trim() }]
      : [],
  );

  return (
    <main className="reading-shell etw-reading-shell" id="main-content">
      <Link className="etw-back-link" href="/writings">
        <span aria-hidden="true">←</span> All writings
      </Link>

      <header className="etw-reading-header">
        <p className="etw-reading-eyebrow">{articleCategory}</p>
        <h1>{tract.title}</h1>
        <div className="etw-reading-meta">
          <span className="etw-reading-author">By {tract.author}</span>
          <time dateTime={tract.date}>{formatTractDate(tract.date)}</time>
          <span>{formatReadTime(tract.reading_minutes)}</span>
        </div>
      </header>

      <ScrollIndex selector="#writing-body h1, #writing-body h2, #writing-body h3, #writing-body h4">
        <ReadingTools key={tract.slug} title={tract.title} />

        {headings.length > 1 && (
          <details className="writing-mobile-toc">
            <summary>In this writing</summary>
            <nav aria-label="Article contents">
              {headings.map((heading) => (
                <a href={`#${heading.id}`} key={heading.id}>
                  {heading.text}
                </a>
              ))}
            </nav>
          </details>
        )}

        {imageUrl && (
          <MediaImage
            alt={tract.cover_image_alt || tract.title}
            className="design-reading-image etw-reading-cover"
            hideOnError
            loading="eager"
            sizes="(max-width: 680px) 100vw, 720px"
            src={imageUrl}
          />
        )}

        <TractBody blocks={tract.blocks} closingNote={tract.closing_note} />
        <ReaderFeedback />
      </ScrollIndex>

      {related && (
        <section className="design-related-reading" aria-labelledby="design-related-title">
          <h2 id="design-related-title">Keep reading</h2>
          <Link className="design-related-card" href={`/tracts/${related.slug}`}>
            {resolveMediaUrl(related.cover_image) ? (
              <MediaImage
                alt=""
                className="design-related-image"
                sizes="120px"
                src={resolveMediaUrl(related.cover_image) || ""}
              />
            ) : (
              <span className="design-related-image design-related-image-empty" aria-hidden="true" />
            )}
            <span className="design-related-copy">
              <span className="design-related-meta">
                {resolveWritingType(related) === "biblical-tract" ? "Biblical tract" : "Reflection"}{" "}
                <span>· &nbsp;{formatReadTime(related.reading_minutes)}</span>
              </span>
              <span className="design-related-title">{related.title}</span>
            </span>
            <span className="design-related-next">
              Read next <span aria-hidden="true">→</span>
            </span>
          </Link>
        </section>
      )}
    </main>
  );
}
