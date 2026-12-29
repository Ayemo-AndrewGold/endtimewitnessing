"use client";

import { useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "@/lib/api";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function UnsubscribeModal({
  token = "",
  onClose,
}: {
  token?: string;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [doneMessage, setDoneMessage] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  async function submitUnsubscribe(body: { token?: string; email?: string }) {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE_URL}/subscribers/unsubscribe`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          typeof data?.detail === "string"
            ? data.detail
            : "We couldn't process your request right now. Please try again.",
        );
        return;
      }
      setEmail("");
      setDoneMessage(
        data?.message || "You have been unsubscribed from EndtimeWitness emails.",
      );
    } catch {
      setError("Could not reach the server right now. Please try again in a moment.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleEmailSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Please enter your email address so we know which seat to clear.");
      emailRef.current?.focus();
      return;
    }
    if (!EMAIL_RE.test(trimmed)) {
      setError("Please enter a valid email address, like you@example.com.");
      emailRef.current?.focus();
      return;
    }
    void submitUnsubscribe({ email: trimmed });
  }

  return (
    <dialog
      aria-labelledby="unsubscribe-modal-title"
      className="editorial-dialog subscribe-dialog unsubscribe-dialog"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      ref={dialogRef}
    >
      <div className="editorial-modal-content">
        <div className="share-modal-heading">
          <div>
            <p className="modal-eyebrow">EndtimeWitness by email</p>
            <h2 id="unsubscribe-modal-title">
              {doneMessage ? "Your seat is always warm" : "Leaving the reading table?"}
            </h2>
            {!doneMessage && (
              <p>
                We’ll miss dropping quiet reflections in your inbox—we only write when
                there’s something worth sitting with. Sure you want to step out?
              </p>
            )}
          </div>
          <button
            aria-label="Close unsubscribe dialog"
            className="share-modal-close"
            onClick={onClose}
            type="button"
          >
            ×
          </button>
        </div>

        {doneMessage ? (
          <div className="subscribe-success" role="status">
            <p className="subscribe-success-copy">
              {doneMessage} No hard feelings—whenever you want back in, the door’s open.
            </p>
            <button
              className="subscribe-submit-button"
              onClick={onClose}
              type="button"
            >
              Back to reading
            </button>
          </div>
        ) : token ? (
          <div className="unsubscribe-state">
            {error && (
              <p className="subscribe-error" role="alert">
                {error}
              </p>
            )}
            <div className="unsubscribe-actions unsubscribe-actions-stacked">
              <button
                className="subscribe-submit-button"
                onClick={onClose}
                type="button"
              >
                Actually, keep me on the list
              </button>
              <button
                className="unsubscribe-secondary-btn"
                disabled={submitting}
                onClick={() => void submitUnsubscribe({ token })}
                type="button"
              >
                {submitting ? "Updating…" : "Yes, unsubscribe me"}
              </button>
            </div>
          </div>
        ) : (
          <form className="subscribe-form" noValidate onSubmit={handleEmailSubmit}>
            <label className="subscribe-field" htmlFor="unsubscribe-email">
              <span className="subscribe-label">Email address</span>
              <input
                aria-describedby={error ? "unsubscribe-error" : undefined}
                aria-invalid={error ? true : undefined}
                autoComplete="email"
                autoFocus
                className="subscribe-input"
                disabled={submitting}
                id="unsubscribe-email"
                onChange={(event) => {
                  setEmail(event.target.value);
                  if (error) setError(null);
                }}
                placeholder="you@example.com"
                ref={emailRef}
                required
                type="email"
                value={email}
              />
            </label>

            {error && (
              <p className="subscribe-error" id="unsubscribe-error" role="alert">
                {error}
              </p>
            )}

            <div className="unsubscribe-actions unsubscribe-actions-stacked">
              <button
                className="subscribe-submit-button"
                onClick={onClose}
                type="button"
              >
                Actually, keep me on the list
              </button>
              <button
                className="unsubscribe-secondary-btn"
                disabled={submitting}
                type="submit"
              >
                {submitting ? "Updating…" : "Yes, unsubscribe me"}
              </button>
            </div>
          </form>
        )}
      </div>
    </dialog>
  );
}
