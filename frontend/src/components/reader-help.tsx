"use client";

import Image from "next/image";
import { useState } from "react";

export function ReaderHelp({
  floating = false,
  question = "What does it mean to watch?",
  answer = "In Matthew 24:42, Jesus calls his followers to stay ready. Readiness is a daily practice of prayer and faithfulness, rather than trying to predict a date.",
}: {
  floating?: boolean;
  question?: string;
  answer?: string;
}) {
  const [open, setOpen] = useState(false);
  const [showAnswer, setShowAnswer] = useState(false);
  const [personalQuestion, setPersonalQuestion] = useState("");
  const whatsappHref = `https://wa.me/2348124106198?text=${encodeURIComponent(personalQuestion.trim() || "Hello GCFT Church, I have a question about a reading.")}`;

  return (
    <div className={`reader-help${floating ? " reader-help-floating" : ""}`}>
      <button
        aria-expanded={open}
        aria-haspopup="dialog"
        className={`reader-help-trigger${floating ? " reader-help-floating-trigger" : ""}`}
        onClick={() => {
          setShowAnswer(false);
          setOpen((current) => !current);
        }}
        type="button"
      >
        <Image alt="" height={17} src="/images/figma/chat-with-sparkle.svg" width={17} />
        {floating ? "Ask a question" : "Reader help"}
      </button>

      {open && (
        <section aria-label="Reader help" className="reader-help-panel" role="dialog">
          <header className="reader-help-panel-heading">
            <span className="reader-help-icon" aria-hidden="true">
              <Image alt="" height={20} src="/images/figma/chat-with-sparkle.svg" width={20} />
            </span>
            <h2>Reader help</h2>
            <button aria-label="Close reader help" className="reader-help-close" onClick={() => setOpen(false)} type="button">×</button>
          </header>
          {showAnswer ? (
            <>
              <p className="reader-help-question">{question}</p>
              <div className="reader-help-answer">
                <p className="reader-help-label">From the reading</p>
                <p>{answer}</p>
              </div>
            </>
          ) : (
            <>
              <p className="reader-help-intro">Have a question about a reading? Start with the question below, or contact GCFT Church.</p>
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
            <a className="reader-help-website-link" href="https://gcftchurch.org" rel="noreferrer" target="_blank">
              Visit gcftchurch.org <Image alt="" height={15} src="/images/figma/external-link.svg" width={15} />
            </a>
          </div>
        </section>
      )}
    </div>
  );
}
