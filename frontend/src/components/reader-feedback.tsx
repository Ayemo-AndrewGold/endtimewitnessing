"use client";

export function ReaderFeedback({ onShare }: { onShare?: () => void }) {
  return (
    <section className="design-reader-feedback" aria-label="Share this writing">
      <div>
        <p className="design-reader-feedback-title">Pass this writing along</p>
        <p className="design-reader-feedback-note">
          If this message encouraged you, share it with someone who may need to read it today.
        </p>
      </div>
      <div className="design-reader-feedback-actions is-single">
        <button onClick={onShare} type="button">
          <svg
            aria-hidden="true"
            fill="none"
            height="18"
            stroke="currentColor"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
            width="18"
          >
            <path d="M12 15V3" />
            <path d="m7.5 7.5 4.5-4.5 4.5 4.5" />
            <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
          </svg>
          Share writing
        </button>
      </div>
    </section>
  );
}
