"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteHeader() {
  const isWritingsPage = usePathname() === "/writings";

  function handleSubscribeClick(event: React.MouseEvent<HTMLAnchorElement>) {
    const section = document.getElementById("subscribe");
    if (!section) return;
    event.preventDefault();
    window.history.replaceState(null, "", "#subscribe");
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    section.scrollIntoView({ behavior: prefersReduced ? "auto" : "smooth", block: "start" });
    const emailInput = document.getElementById("footer-email");
    if (emailInput instanceof HTMLInputElement) {
      emailInput.focus({ preventScroll: true });
    }
  }

  return (
    <>
      <header className="site-header figma-site-header">
        <Link className="wordmark figma-wordmark" href="/" aria-label="EndtimeWitness home">
          <Image alt="EndtimeWitness" className="figma-brand-logo" height={56} priority src="/images/brand-horizontal-color.png" width={240} />
        </Link>

        <nav className="primary-navigation figma-navigation" aria-label="Main navigation">
          <Link className="navigation-link" href={isWritingsPage ? "/writings#latest" : "/writings"}>
            {isWritingsPage ? "Writings" : "Library"}
          </Link>
          <Link
            className="subscribe-button figma-subscribe-button"
            href={isWritingsPage ? "/writings#subscribe" : "/#subscribe"}
            onClick={handleSubscribeClick}
          >
            <Image alt="" height={17} src="/images/figma/envelope.svg" width={17} />
            Subscribe
          </Link>
        </nav>
      </header>
    </>
  );
}
