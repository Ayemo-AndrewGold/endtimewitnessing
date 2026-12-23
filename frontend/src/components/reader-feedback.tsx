"use client";

import { useState } from "react";

export function ReaderFeedback() {
  const [answer, setAnswer] = useState<"yes" | "no" | null>(null);

  return (
    <section className="design-reader-feedback" aria-label="Reading feedback">
      <div>
        <p className="design-reader-feedback-title">Was this reading helpful?</p>
        <p className="design-reader-feedback-note">
          {answer ? "Thank you for sharing your feedback." : "Let us know what you thought."}
        </p>
      </div>
      <div className="design-reader-feedback-actions">
        <button aria-pressed={answer === "yes"} onClick={() => setAnswer("yes")} type="button">
          <span aria-hidden="true">↑</span> Yes
        </button>
        <button aria-pressed={answer === "no"} onClick={() => setAnswer("no")} type="button">
          <span aria-hidden="true">↓</span> No
        </button>
      </div>
    </section>
  );
}
