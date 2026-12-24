"use client";

import Image from "next/image";
import Link from "next/link";
import { MediaImage } from "@/components/media-image";
import { resolveMediaUrl } from "@/lib/api";
import {
  type TractSummary,
  formatReadTime,
  formatTractDate,
  formatViewCount,
} from "@/lib/tracts";

function categoryFor(tract: TractSummary) {
  const tags = tract.tags.map((tag) => tag.toLowerCase());
  return tags.some((tag) => /scripture|bible|biblical/.test(tag))
    ? "Biblical tract"
    : "Reflection";
}

export function TractCard({ tract, eager = false }: {
  tract: TractSummary;
  eager?: boolean;
}) {
  const imageUrl = resolveMediaUrl(tract.cover_image);
  const href = `/tracts/${tract.slug}`;
  const category = categoryFor(tract);

  return (
    <article className={`tract-card figma-tract-card${imageUrl ? "" : " tract-card-text-only"}`}>
      {imageUrl ? (
        <Link className="tract-image-link" href={href} aria-label={`Read ${tract.title}`}>
          <div className="tract-image-wrap">
            <MediaImage className="tract-image" src={imageUrl} alt={tract.cover_image_alt || tract.title} sizes="(max-width: 680px) 100vw, (max-width: 960px) 50vw, 33vw" loading={eager ? "eager" : "lazy"} />
          </div>
        </Link>
      ) : (
        <Link className="tract-image-link tract-image-link-empty" href={href} aria-label={`Read ${tract.title}`}>
          <div className="tract-image-wrap" />
        </Link>
      )}

      <div className="tract-card-details figma-tract-card-details">
        <div className="figma-card-meta">
          <span className={`writing-type-chip${category === "Biblical tract" ? " writing-type-chip-tract" : ""}`}>
            {category}
          </span>
          <span>{formatReadTime(tract.reading_minutes)}</span>
        </div>

        <Link className="tract-title-link" href={href}>
          <h3>{tract.title}</h3>
        </Link>

        <p className="tract-summary">{tract.excerpt}</p>

        <div className="figma-card-publication">
          <span><Image alt="" height={14} src="/images/figma/calendar.svg" width={14} />{formatTractDate(tract.date)}</span>
          <Image alt="" height={3} src="/images/figma/metadata-dot.svg" width={3} />
          <span><Image alt="" height={15} src="/images/figma/eye.svg" width={15} />{formatViewCount(tract.views)}</span>
        </div>

        <Link className="tract-read-cue figma-card-read" href={href}>
          Read {category.toLowerCase()} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}
