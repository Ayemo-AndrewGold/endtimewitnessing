"use client";

import Image from "next/image";
import Link from "next/link";
import { MediaImage } from "@/components/media-image";
import { resolveMediaUrl } from "@/lib/api";
import {
  type TractSummary,
  formatReadTime,
  formatTractDate,
  resolveWritingType,
} from "@/lib/tracts";

function categoryLabelFor(tract: TractSummary) {
  return resolveWritingType(tract) === "biblical-tract"
    ? "Biblical tract"
    : "Reflection";
}

export function TractCard({ tract, eager = false }: {
  tract: TractSummary;
  eager?: boolean;
}) {
  const imageUrl = resolveMediaUrl(tract.cover_image);
  const href = `/tracts/${tract.slug}`;
  const category = categoryLabelFor(tract);

  return (
    <article className={`tract-card figma-tract-card${imageUrl ? "" : " tract-card-text-only"}`}>
      {imageUrl && (
        <div className="tract-image-wrap">
          <MediaImage
            className="tract-image"
            src={imageUrl}
            alt={tract.cover_image_alt || tract.title}
            sizes="(max-width: 680px) 100vw, (max-width: 960px) 50vw, 33vw"
            loading={eager ? "eager" : "lazy"}
          />
        </div>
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

        <div className="figma-card-footer">
          <div className="figma-card-publication">
            <span>
              <Image alt="" height={14} src="/images/figma/calendar.svg" width={14} />
              {formatTractDate(tract.date)}
            </span>
          </div>

          <span aria-hidden="true" className="tract-read-cue figma-card-read">
            Read {category.toLowerCase()} <span>→</span>
          </span>
        </div>
      </div>
    </article>
  );
}
