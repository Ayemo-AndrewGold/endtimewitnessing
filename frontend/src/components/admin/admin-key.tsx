"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useState, useSyncExternalStore } from "react";
import { API_BASE_URL } from "@/lib/api";

const KEY_STORAGE = "gw-admin-key";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function readKey(): string | null {
  try {
    return sessionStorage.getItem(KEY_STORAGE);
  } catch {
    return null;
  }
}

export function useAdminKey() {
  const snapshot = useSyncExternalStore<string | null | undefined>(
    subscribe,
    readKey,
    () => undefined,
  );
  const ready = snapshot !== undefined;
  const key = snapshot ?? null;

  const setKey = useCallback((next: string | null) => {
    try {
      if (next) sessionStorage.setItem(KEY_STORAGE, next);
      else sessionStorage.removeItem(KEY_STORAGE);
    } catch {
      /* storage unavailable */
    }
    window.dispatchEvent(new Event("storage"));
  }, []);

  return { key, ready, setKey };
}

export function KeyGate({
  error,
  notice,
  onSubmit,
}: {
  error?: string | null;
  notice?: string | null;
  onSubmit: (key: string) => void;
}) {
  const [value, setValue] = useState("");
  const [reveal, setReveal] = useState(false);
  const [checking, setChecking] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const displayedError = localError || error;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || checking) return;
    setLocalError(null);
    setChecking(true);

    try {
      const res = await fetch(`${API_BASE_URL}/tracts/admin`, {
        method: "GET",
        headers: { "X-API-Key": trimmed },
        cache: "no-store",
        signal: AbortSignal.timeout(10000),
      });
      if (res.status === 401 || res.status === 403) {
        setLocalError("That admin key was not accepted. Please check and try again.");
        return;
      }
      if (!res.ok) {
        setLocalError(`Server returned ${res.status}. Please try again.`);
        return;
      }
      onSubmit(trimmed);
    } catch {
      setLocalError("Could not reach the backend server. Make sure it is running.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <main className="admin-gate-shell">
      <div className="admin-gate-card">
        <div className="admin-gate-brand">
          <Image alt="EndtimeWitness" height={47} src="/images/brand-horizontal-color.png" width={200} />
          <span>Studio</span>
        </div>
        <h1 className="admin-gate-title">Sign in to publish</h1>
        <p className="admin-gate-copy">
          Enter your studio key to write, edit, and publish writings or view email
          subscribers.
        </p>

        <form className="admin-gate-form" onSubmit={handleSubmit}>
          <label className="admin-field">
            <span className="admin-label">Studio key</span>
            <div className="admin-password-wrap">
              <input
                autoFocus
                autoComplete="current-password"
                className="admin-input"
                disabled={checking}
                id="admin-key"
                onChange={(event) => setValue(event.target.value)}
                placeholder="Enter studio key"
                type={reveal ? "text" : "password"}
                value={value}
              />
              <button
                aria-label={reveal ? "Hide studio key" : "Show studio key"}
                className="admin-reveal-btn"
                onClick={() => setReveal((current) => !current)}
                type="button"
              >
                {reveal ? "Hide" : "Show"}
              </button>
            </div>
          </label>

          {notice && !displayedError && (
            <p className="admin-gate-notice" role="status">
              {notice}
            </p>
          )}

          {displayedError && (
            <p className="subscribe-error" role="alert">
              {displayedError}
            </p>
          )}

          <button
            className="admin-primary-btn"
            disabled={checking || !value.trim()}
            type="submit"
          >
            {checking ? "Verifying…" : "Unlock studio"}
          </button>
        </form>

        <div className="admin-gate-footer">
          <Link className="reading-back-link" href="/">
            <span aria-hidden="true">←</span> Return to EndtimeWitness
          </Link>
        </div>
      </div>
    </main>
  );
}
