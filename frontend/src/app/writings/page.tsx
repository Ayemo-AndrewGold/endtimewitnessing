import { Suspense } from "react";
import type { Metadata } from "next";
import { ReaderHelp } from "@/components/reader-help";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { SITE_URL } from "@/lib/api";
import { HomeTractCollection } from "@/components/home-tract-collection";

export const metadata: Metadata = {
  title: "Writings",
  description:
    "Browse biblical tracts and Christian reflections. Explore Scripture, faith, readiness, and hope in thoughtful, readable writing.",
  alternates: { canonical: "/writings" },
  openGraph: {
    title: "Writings | EndtimeWitness",
    description:
      "Browse biblical tracts and Christian reflections on Scripture, faith, readiness, and hope.",
    url: `${SITE_URL}/writings`,
  },
};

export default function WritingsPage() {
  return (
    <>
      <SiteHeader />
      <main className="writings-page">
        <header className="writings-intro">
          <p className="eyebrow">The reading library</p>
          <h1>Writings</h1>
          <p>Take your time with a reflection, or explore what Scripture teaches through a biblical tract.</p>
        </header>
        <Suspense fallback={<section className="figma-library figma-library-archive" aria-busy="true" />}>
          <HomeTractCollection variant="archive" />
        </Suspense>
      </main>
      <SiteFooter />
      <ReaderHelp floating />
    </>
  );
}
