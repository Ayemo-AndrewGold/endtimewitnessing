"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useRef, useState } from "react";
import { UnsubscribeModal } from "@/components/unsubscribe-modal";
import { API_BASE_URL } from "@/lib/api";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function UnsubscribeQueryWatcher() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const token = searchParams.get("unsubscribe")?.trim() || "";

  if (!token) return null;

  return (
    <UnsubscribeModal
      onClose={() => router.replace(pathname, { scroll: false })}
      token={token}
    />
  );
}

export function SiteFooter() {
  const emailRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errorField, setErrorField] = useState<"email" | "consent" | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [unsubscribeOpen, setUnsubscribeOpen] = useState(false);

  async function handleSubscribe(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setErrorField(null);
    setSuccessMessage(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setError("Please enter your email address.");
      setErrorField("email");
      emailRef.current?.focus();
      return;
    }
    if (!EMAIL_RE.test(trimmed)) {
      setError("Please enter a valid email address, like you@example.com.");
      setErrorField("email");
      emailRef.current?.focus();
      return;
    }
    if (!consent) {
      setError("Please check the box to confirm you want to receive writings by email.");
      setErrorField("consent");
      consentRef.current?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/subscribers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed, consent: true }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        const message =
          res.status === 422
            ? "Please enter a valid email address and confirm your consent."
            : typeof data?.detail === "string"
              ? data.detail
              : "Could not complete your subscription. Please try again.";
        setError(message);
        setErrorField("email");
        emailRef.current?.focus();
        return;
      }

      setEmail("");
      setConsent(false);
      setSuccessMessage(
        data?.message || "Thank you for subscribing. New writings will be sent to your inbox.",
      );
    } catch {
      setError("Could not reach the server right now. Please try again in a moment.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleClearEmail() {
    setEmail("");
    if (errorField === "email") {
      setError(null);
      setErrorField(null);
    }
    emailRef.current?.focus();
  }

  return (
    <footer className="site-footer-shell">
      <section className="site-footer figma-site-footer" id="subscribe" aria-labelledby="subscribe-heading">
        <div className="site-footer-inner figma-site-footer-inner">
          <div className="site-footer-brand">
            <p className="eyebrow footer-eyebrow">
              <Image alt="" height={17} src="/images/figma/footer-envelope.svg" width={17} />
              The reading letter
            </p>
            <h2 id="subscribe-heading">A quiet moment in your inbox</h2>
            <p className="site-footer-note">New tracts and reflections, shared by email.</p>
          </div>

          <form className="footer-subscribe-form" noValidate onSubmit={handleSubscribe}>
            <label htmlFor="footer-email">Email address</label>
            <div className={`footer-subscribe-controls${errorField === "email" ? " has-error" : ""}`}>
              <input
                aria-describedby={error && errorField === "email" ? "footer-subscribe-error" : undefined}
                aria-invalid={errorField === "email" ? true : undefined}
                autoComplete="email"
                disabled={submitting}
                id="footer-email"
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (errorField === "email") {
                    setError(null);
                    setErrorField(null);
                  }
                }}
                placeholder="you@example.com"
                ref={emailRef}
                required
                type="email"
                value={email}
              />
              {email && !submitting && (
                <button
                  aria-label="Clear email"
                  className="footer-subscribe-clear"
                  onClick={handleClearEmail}
                  type="button"
                >
                  <span aria-hidden="true">×</span>
                </button>
              )}
              <button className="footer-subscribe-submit" disabled={submitting} type="submit">
                {submitting ? "Subscribing…" : (
                  <>
                    Subscribe <span aria-hidden="true">→</span>
                  </>
                )}
              </button>
            </div>

            <label className="footer-subscribe-consent">
              <input
                aria-describedby={error && errorField === "consent" ? "footer-subscribe-error" : undefined}
                aria-invalid={errorField === "consent" ? true : undefined}
                checked={consent}
                disabled={submitting}
                onChange={(event) => {
                  setConsent(event.target.checked);
                  if (errorField === "consent") {
                    setError(null);
                    setErrorField(null);
                  }
                }}
                ref={consentRef}
                type="checkbox"
              />
              <span>I agree to receive new writings by email.</span>
            </label>
            <p className="footer-subscribe-privacy">
              Occasional new writings only — never shared,{" "}
              <button
                className="footer-unsubscribe-link"
                onClick={() => setUnsubscribeOpen(true)}
                type="button"
              >
                unsubscribe anytime
              </button>
              .
            </p>

            {error && (
              <p
                className="footer-subscribe-message footer-subscribe-error"
                id="footer-subscribe-error"
                role="alert"
              >
                <span aria-hidden="true">⚠</span> {error}
              </p>
            )}
            {successMessage && (
              <p className="footer-subscribe-message footer-subscribe-success" role="status">
                <span aria-hidden="true">✓</span> {successMessage}
              </p>
            )}
          </form>
        </div>
      </section>

      <div className="figma-bottom-footer">
        <div>
          <Link className="footer-brand-link" href="/" aria-label="EndtimeWitness home">
            <Image alt="EndtimeWitness" height={47} src="/images/brand-horizontal-color.png" width={200} />
          </Link>
          <p>Biblical tracts and reflections</p>
        </div>
        <a href="https://gcftchurch.org" rel="noreferrer" target="_blank">
          GCFT Church <Image alt="" height={15} src="/images/figma/external-link.svg" width={15} />
        </a>
      </div>

      {unsubscribeOpen && (
        <UnsubscribeModal onClose={() => setUnsubscribeOpen(false)} />
      )}
      <Suspense fallback={null}>
        <UnsubscribeQueryWatcher />
      </Suspense>
    </footer>
  );
}
