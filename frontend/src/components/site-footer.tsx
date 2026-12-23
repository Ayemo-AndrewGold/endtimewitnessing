"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { SubscribeModal } from "@/components/subscribe-modal";

export function SiteFooter() {
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [email, setEmail] = useState("");

  function openSubscription(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubscribeOpen(true);
  }

  return (
    <>
      <footer className="site-footer figma-site-footer" id="subscribe">
        <div className="site-footer-inner figma-site-footer-inner">
          <div className="site-footer-brand">
            <p className="eyebrow footer-eyebrow"><Image alt="" height={17} src="/images/figma/footer-envelope.svg" width={17} />The reading letter</p>
            <h2>A quiet moment in your inbox</h2>
            <p className="site-footer-note">New tracts and reflections, shared by email.</p>
          </div>
          <form className="footer-subscribe-form" onSubmit={openSubscription}>
            <label htmlFor="footer-email">Email address</label>
            <div className="footer-subscribe-controls">
              <input autoComplete="email" id="footer-email" onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required type="email" value={email} />
              <button type="submit">Subscribe <span aria-hidden="true">→</span></button>
            </div>
            <p>Unsubscribe anytime.</p>
          </form>
        </div>
      </footer>

      <footer className="figma-bottom-footer">
        <div>
          <Link className="footer-brand-link" href="/" aria-label="EndtimeWitness home">
            <Image alt="EndtimeWitness" height={47} src="/images/brand-horizontal-color.png" width={200} />
          </Link>
          <p>Biblical tracts and reflections</p>
        </div>
        <a href="https://gcftchurch.org" rel="noreferrer" target="_blank">
          GCFT Church <Image alt="" height={15} src="/images/figma/external-link.svg" width={15} />
        </a>
      </footer>

      {subscribeOpen && <SubscribeModal initialEmail={email} onClose={() => setSubscribeOpen(false)} />}
    </>
  );
}
