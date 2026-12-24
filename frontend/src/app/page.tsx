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
      <main className="home-content figma-home-content">
        <section className="welcome" aria-labelledby="welcome-title">
          <div className="welcome-copy">
            <h1 id="welcome-title">
              <span className="welcome-heading-line">Read deeply.</span>
              <em className="welcome-heading-em">Live faithfully.</em>
            </h1>
            <p className="welcome-description">
              Biblical tracts and reflections for those seeking to understand Scripture and live it out with hope.
            </p>
            <div className="welcome-actions">
              <Link className="welcome-primary-action" href="/writings">
                Explore writings <span aria-hidden="true">→</span>
              </Link>
          <Suspense fallback={<Link className="welcome-featured-action" href="/writings">Read the featured reflection</Link>}>
            <FeaturedReflectionLink />
          </Suspense>
            </div>
          </div>
          <HeroCarousel />
        </section>

        <Suspense
          fallback={
            <section className="latest-section" aria-busy="true">
              <div className="section-heading">
                <h2>Latest tracts</h2>
              </div>
            </section>
          }
        >
          <HomeTractCollection />
        </Suspense>
      </main>
      <SiteFooter />
      <ReaderHelp floating />
    </>
  );
}
