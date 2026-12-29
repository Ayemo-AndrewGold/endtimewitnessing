import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { ReaderHelp } from "@/components/reader-help";
import { SiteFooter } from "@/components/site-footer";
import { TractReader } from "@/components/tract-reader";
import { SITE_URL, resolveMediaUrl } from "@/lib/api";
import { fetchTractBySlug } from "@/lib/tracts";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const canonical = `/tracts/${encodeURIComponent(slug)}`;

  try {
    const tract = await fetchTractBySlug(slug);
    if (!tract) {
      return { title: "Writing not found", robots: { index: false, follow: true } };
    }

    const description =
      tract.excerpt.trim().slice(0, 300) ||
      "Read a biblical tract or Christian reflection from EndtimeWitness.";
    const image = resolveMediaUrl(tract.cover_image) || "/images/brand-social-preview.png";
    return {
      title: tract.title,
      description,
      alternates: { canonical },
      openGraph: {
        type: "article",
        title: tract.title,
        description,
        url: `${SITE_URL}${canonical}`,
        publishedTime: tract.date || undefined,
        modifiedTime: tract.updated_at || undefined,
        authors: tract.author ? [tract.author] : undefined,
        images: [{ url: image, alt: tract.cover_image_alt || tract.title }],
      },
      twitter: {
        card: "summary_large_image",
        title: tract.title,
        description,
        images: [image],
      },
    };
  } catch {
    return { title: "Biblical Tracts & Christian Reflections", alternates: { canonical } };
  }
}

async function DynamicMetadataMarker() {
  await connection();
  return null;
}

async function TractReaderShell({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <TractReader key={slug} slug={slug} />;
}

export default function TractPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <>
      <Suspense fallback={null}>
        <DynamicMetadataMarker />
      </Suspense>
      <header className="article-site-nav">
        <Link className="article-library-link" href="/writings">
          <span aria-hidden="true">←</span> Reading library
        </Link>
        <Link className="article-site-wordmark" href="/" aria-label="EndtimeWitness home">
          <Image alt="EndtimeWitness" height={42} src="/images/brand-horizontal-color.png" width={180} />
        </Link>
      </header>
      <Suspense
        fallback={
          <main className="reading-shell" aria-busy="true">
            <div className="article-skeleton">
              <div className="skeleton-block skeleton-meta" />
              <div className="skeleton-block skeleton-article-title" />
              <div className="skeleton-block skeleton-line" />
            </div>
          </main>
        }
      >
        <TractReaderShell params={params} />
      </Suspense>
      <SiteFooter />
      <ReaderHelp floating />
    </>
  );
}
