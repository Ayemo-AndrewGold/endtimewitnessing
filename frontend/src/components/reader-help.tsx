"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

function HelpIcon() {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="17"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      width="17"
    >
      <circle cx="12" cy="12" r="9.5" />
      <path d="M9.5 9.25a2.6 2.6 0 0 1 5.05.8c0 1.85-2.55 2.3-2.55 3.95" />
      <circle cx="12" cy="17.2" fill="currentColor" r="0.7" stroke="none" />
    </svg>
  );
}

export function ReaderHelp({
  floating = false,
  question = "What does it mean to watch?",
  answer = "In Matthew 24:42, Jesus calls his followers to stay ready. Readiness is a daily practice of prayer and faithfulness, rather than trying to predict a date.",
  answerLabel = "From the reading",
}: {
  floating?: boolean;
  question?: string;
  answer?: string;
  answerLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [personalQuestion, setPersonalQuestion] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogTitle = floating ? "Ask a question" : "Reader help";
  const whatsappHref = `https://wa.me/2348124106198?text=${encodeURIComponent(
    personalQuestion.trim() || "Hello GCFT Church, I have a question about a reading.",
  )}`;

  function closePanel() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
        return;
      }
      if (event.key === "Tab" && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], textarea:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    function handlePointerDown(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [open]);

  return (
    <div
      className={`reader-help${floating ? " reader-help-floating" : ""}`}
      ref={containerRef}
    >
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`reader-help-trigger${floating ? " reader-help-floating-trigger" : ""}`}
        onClick={() => {
          setShowAnswer(false);
          setOpen((current) => !current);
        }}
        ref={triggerRef}
        type="button"
      >
        <HelpIcon />
        {dialogTitle}
      </button>

      {open && (
        <section
          aria-labelledby="reader-help-title"
          aria-modal="true"
          className="reader-help-panel"
          ref={panelRef}
          role="dialog"
        >
          <header className="reader-help-panel-heading">
            <span className="reader-help-icon" aria-hidden="true">
              <HelpIcon />
            </span>
            <h2 id="reader-help-title">{dialogTitle}</h2>
            <button
              aria-label={`Close ${dialogTitle.toLowerCase()}`}
              className="reader-help-close"
              onClick={closePanel}
              ref={closeRef}
              type="button"
            >
              ×
            </button>
          </header>
          {showAnswer ? (
            <>
              <button
                className="reader-help-back"
                onClick={() => setShowAnswer(false)}
                type="button"
              >
                <span aria-hidden="true">←</span> Back
              </button>
              <p className="reader-help-question">{question}</p>
              <div className="reader-help-answer">
                <p className="reader-help-label">{answerLabel}</p>
                <p>{answer}</p>
              </div>
            </>
          ) : (
            <>
              <p className="reader-help-intro">
                Have a question about a writing? Start with the question below, or reach out to GCFT Church.
              </p>
              <div className="reader-help-suggestion">
                <p className="reader-help-label">Suggested question</p>
                <button className="reader-help-question" onClick={() => setShowAnswer(true)} type="button">
                  {question}<span aria-hidden="true">→</span>
                </button>
              </div>
            </>
          )}
          <div className="reader-help-contact">
            <label htmlFor="reader-help-question-input">Have a personal or follow-up question?</label>
            <textarea
              id="reader-help-question-input"
              onChange={(event) => setPersonalQuestion(event.target.value)}
              placeholder="Type your question here…"
              rows={3}
              value={personalQuestion}
            />
            <a href={whatsappHref} rel="noreferrer" target="_blank">
              Continue in WhatsApp <Image alt="" height={15} src="/images/figma/external-link.svg" width={15} />
            </a>
            <p className="reader-help-external-note">
              Opens an external WhatsApp chat with GCFT Church. Prefer not to use WhatsApp? Contact us on our website below.
            </p>
            <a className="reader-help-website-link" href="https://gcftchurch.org" rel="noreferrer" target="_blank">
              Visit gcftchurch.org <Image alt="" height={15} src="/images/figma/external-link.svg" width={15} />
            </a>
          </div>
        </section>
      )}
    </div>
  );
}
