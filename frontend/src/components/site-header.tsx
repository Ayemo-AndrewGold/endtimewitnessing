"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function SiteHeader() {
  const isWritingsPage = usePathname() === "/writings";

  return (
    <>
      <header className="site-header figma-site-header">
        <Link className="wordmark figma-wordmark" href="/" aria-label="EndtimeWitness home">
          <Image alt="EndtimeWitness" className="figma-brand-logo" height={56} priority src="/images/brand-horizontal-color.png" width={240} />
        </Link>

        <nav className="primary-navigation figma-navigation" aria-label="Main navigation">
          <Link className="navigation-link" href={isWritingsPage ? "/writings#latest" : "/writings"}>
            {isWritingsPage ? "Writings" : "Reading library"}
          </Link>
          <Link className="subscribe-button figma-subscribe-button" href={isWritingsPage ? "/writings#subscribe" : "/#subscribe"}>
            <Image alt="" height={17} src="/images/figma/envelope.svg" width={17} />
            Subscribe
          </Link>
        </nav>
      </header>
    </>
  );
}
