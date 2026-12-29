import { Suspense } from "react";
import Link from "next/link";
import { FeaturedReflectionLink } from "@/components/featured-reflection-link";
import { HeroCarousel } from "@/components/hero-carousel";
import { ReaderHelp } from "@/components/reader-help";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { HomeTractCollection } from "@/components/home-tract-collection";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main className="home-content figma-home-content" id="main-content">
        <section className="welcome" aria-labelledby="welcome-title">
          <div className="welcome-copy">
            <h1 id="welcome-title">
              <span className="welcome-heading-line">Read deeply.</span>
              <em className="welcome-heading-em">Live faithfully.</em>
            </h1>
            <p className="welcome-description">
              Tracts and reflections for those seeking to understand Scripture and live it out with hope.
            </p>
            <div className="welcome-actions">
              <Link className="welcome-primary-action" href="/writings">
                Explore writings <span aria-hidden="true">→</span>
              </Link>
              <Suspense fallback={<span aria-hidden="true" className="welcome-featured-placeholder" />}>
                <FeaturedReflectionLink />
              </Suspense>
            </div>
          </div>
          <HeroCarousel />
        </section>

        <Suspense
          fallback={
            <section className="latest-section figma-library" aria-busy="true" id="latest">
              <header className="figma-library-intro">
                <p className="eyebrow">The reading library</p>
                <h2 id="latest-title">A place to go deeper</h2>
                <p>Take your time with a reflection, or explore what Scripture teaches through a biblical tract.</p>
              </header>
              <div className="tract-grid figma-tract-grid">
                {[1, 2, 3].map((item) => (
                  <div className="tract-card figma-tract-card tract-card-text-only tract-card-skeleton" key={item}>
                    <div className="tract-card-details figma-tract-card-details">
                      <div className="skeleton-block skeleton-meta" />
                      <div className="skeleton-block skeleton-title" />
                      <div className="skeleton-block skeleton-line" />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          }
        >
          <HomeTractCollection />
        </Suspense>
      </main>
      <SiteFooter />
      <ReaderHelp
        answer="Reflections are short devotional pieces for daily encouragement; biblical tracts walk step-by-step through a passage or theme of Scripture."
        answerLabel="About EndtimeWitness"
        floating
        question="How are tracts and reflections different?"
      />
    </>
  );
}
