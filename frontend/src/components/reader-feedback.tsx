"use client";

import { useState } from "react";

export function ReaderFeedback() {
  const [answer, setAnswer] = useState<"yes" | "no" | null>(null);

  return (
    <section className="design-reader-feedback" aria-label="Reading feedback">
      <div>
        <p className="design-reader-feedback-title">Was this reading helpful?</p>
        <p aria-live="polite" className="design-reader-feedback-note">
          {answer ? "Thank you for sharing your feedback." : "Let us know what you thought."}
        </p>
      </div>
      <div className="design-reader-feedback-actions">
        <button aria-label="Yes, this reading was helpful" aria-pressed={answer === "yes"} onClick={() => setAnswer("yes")} type="button">
          <svg aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24">
            <path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3Zm0 0 4.2-7a2 2 0 0 1 3.7 1.2L14 10h5a2 2 0 0 1 2 2l-1.4 7.2A2.2 2.2 0 0 1 17.4 21H7" />
          </svg>
          Helpful
        </button>
        <button aria-label="No, this reading was not helpful" aria-pressed={answer === "no"} onClick={() => setAnswer("no")} type="button">
          <svg aria-hidden="true" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" className="feedback-thumb-down">
            <path d="M7 10v11H4a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1h3Zm0 0 4.2-7a2 2 0 0 1 3.7 1.2L14 10h5a2 2 0 0 1 2 2l-1.4 7.2A2.2 2.2 0 0 1 17.4 21H7" />
          </svg>
          Not helpful
        </button>
      </div>
    </section>
  );
}
