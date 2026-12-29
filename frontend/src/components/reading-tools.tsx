"use client";

import { type KeyboardEvent as ReactKeyboardEvent, type RefObject, useEffect, useRef, useState } from "react";
import { renderBrandedQrCard, type RenderedQrCard } from "@/lib/qr-card";

type ShareMode = "link" | "qr";

function fileSlug(title: string) {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 60) || "endtimewitness-writing"
  );
}

function ShareIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="17" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.75" viewBox="0 0 24 24" width="17">
      <path d="M12 15V3" />
      <path d="m7.5 7.5 4.5-4.5 4.5 4.5" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="15">
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  );
}

function QrIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="15">
      <rect height="7" rx="1" width="7" x="3" y="3" />
      <rect height="7" rx="1" width="7" x="14" y="3" />
      <rect height="7" rx="1" width="7" x="3" y="14" />
      <path d="M14 14h3v3h-3zM20 14v.01M20 18v3h-3M14 20h.01" />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="15">
      <rect height="13" rx="2" width="13" x="9" y="9" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.2" viewBox="0 0 24 24" width="15">
      <path d="m5 12.5 4.5 4.5L19 7" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="15">
      <path d="M12 3v12m0 0-4.5-4.5M12 15l4.5-4.5" />
      <path d="M4 19h16" />
    </svg>
  );
}

function ChatIcon() {
  return (
    <svg aria-hidden="true" fill="none" height="15" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" viewBox="0 0 24 24" width="15">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

export function ReadingTools({
  title,
  openShareRef,
}: {
  title: string;
  openShareRef?: RefObject<(() => void) | null>;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const tabRefs = useRef<Record<ShareMode, HTMLButtonElement | null>>({
    link: null,
    qr: null,
  });
  const [progress, setProgress] = useState(0);
  const [large, setLarge] = useState(false);

  const [shareOpen, setShareOpen] = useState(false);
  const [shareMode, setShareMode] = useState<ShareMode>("link");
  const [shareUrl, setShareUrl] = useState("");
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shareNote, setShareNote] = useState("");
  const [qrRetry, setQrRetry] = useState(0);
  const [qrState, setQrState] = useState<{
    key: string;
    card: RenderedQrCard | null;
    error: boolean;
  }>({ key: "", card: null, error: false });

  const qrKey = shareUrl ? `${shareUrl}|${title}|${qrRetry}` : "";
  const qrCard = qrState.key === qrKey ? qrState.card : null;
  const qrError = qrState.key === qrKey && qrState.error;

  useEffect(() => {
    const article = document.getElementById("writing-body");
    if (!article) return;
    function update() {
      const rect = article!.getBoundingClientRect();
      const distance = Math.max(1, rect.height - window.innerHeight + 160);
      setProgress(
        Math.min(100, Math.max(0, ((160 - rect.top) / distance) * 100)),
      );
    }
    const observer = new ResizeObserver(update);
    observer.observe(article);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (shareOpen && !dialog.open) dialog.showModal();
    if (!shareOpen && dialog.open) dialog.close();
  }, [shareOpen]);

  useEffect(() => {
    if (!shareOpen || shareMode !== "qr" || !shareUrl || !qrKey) return;
    let active = true;
    renderBrandedQrCard(shareUrl, title)
      .then((rendered) => {
        if (active) setQrState({ key: qrKey, card: rendered, error: false });
      })
      .catch(() => {
        if (active) {
          setQrState({ key: qrKey, card: null, error: true });
          setShareNote("Could not generate QR card right now.");
        }
      });
    return () => {
      active = false;
    };
  }, [shareOpen, shareMode, shareUrl, title, qrKey]);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  function openShare() {
    setShareUrl(window.location.href);
    setCanNativeShare(typeof navigator.share === "function");
    setCopied(false);
    setShareNote("");
    setShareOpen(true);
  }

  useEffect(() => {
    if (!openShareRef) return;
    openShareRef.current = () => {
      setShareUrl(window.location.href);
      setCanNativeShare(typeof navigator.share === "function");
      setCopied(false);
      setShareNote("");
      setShareOpen(true);
    };
    return () => {
      openShareRef.current = null;
    };
  }, [openShareRef]);

  function onTabKeyDown(event: ReactKeyboardEvent<HTMLButtonElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    event.preventDefault();
    const next: ShareMode = shareMode === "link" ? "qr" : "link";
    setShareMode(next);
    setShareNote("");
    tabRefs.current[next]?.focus();
  }

  async function copyLink() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setShareNote("");
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, 2500);
    } catch {
      setShareNote("Copy the link from the field above.");
    }
  }

  async function nativeShare() {
    if (!shareUrl || !navigator.share) return;
    try {
      await navigator.share({ title, url: shareUrl });
      setShareOpen(false);
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        setShareNote("Use Copy link or QR card to share this writing.");
      }
    }
  }

  function downloadQr() {
    if (!qrCard) return;
    const url = URL.createObjectURL(qrCard.blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileSlug(title)}-qr.png`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  }

  const whatsappHref = shareUrl
    ? `https://wa.me/?text=${encodeURIComponent(`${title}\n${shareUrl}`)}`
    : "#";

  async function shareQrToWhatsApp() {
    if (!qrCard || !shareUrl) return;
    setShareNote("");
    try {
      const file = new File([qrCard.blob], `${fileSlug(title)}-qr.png`, {
        type: "image/png",
      });

      if (
        typeof navigator.canShare === "function" &&
        navigator.canShare({ files: [file] }) &&
        typeof navigator.share === "function"
      ) {
        await navigator.share({
          files: [file],
          title,
          text: `${title}\n${shareUrl}`,
        });
        return;
      }

      if (
        typeof navigator.clipboard?.write === "function" &&
        typeof ClipboardItem !== "undefined"
      ) {
        await navigator.clipboard.write([
          new ClipboardItem({ "image/png": qrCard.blob }),
        ]);
        setShareNote(
          "QR card copied! Paste it (Ctrl+V / ⌘V) in your WhatsApp chat.",
        );
        window.open(whatsappHref, "_blank", "noopener,noreferrer");
        return;
      }

      downloadQr();
      setShareNote("QR card downloaded — attach it in WhatsApp to share.");
      window.open(whatsappHref, "_blank", "noopener,noreferrer");
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        setShareNote("Use Download PNG and attach it in WhatsApp.");
      }
    }
  }

  return (
    <div className="reading-tools-bar">
      <div className="reading-tools-row">
        <span className="reading-tools-label">Take your time</span>
        <div className="reading-tools-actions">
          <button
            aria-pressed={large}
            className="reading-tool-btn"
            onClick={() => {
              const next = !large;
              setLarge(next);
              document
                .getElementById("writing-body")
                ?.classList.toggle("writing-large", next);
            }}
            type="button"
          >
            <span aria-hidden="true" className="reading-tool-aa">
              Aa
            </span>
            {large ? "Default text" : "Larger text"}
          </button>
          <button
            className="reading-tool-btn"
            onClick={openShare}
            type="button"
          >
            <ShareIcon />
            Share
          </button>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="reading-progress-bottom"
        style={{ transform: `scaleX(${progress / 100})` }}
      />

      <dialog
        aria-label="Share this writing"
        className="editorial-dialog etw-share-dialog"
        onCancel={(event) => {
          event.preventDefault();
          setShareOpen(false);
        }}
        onClick={(event) => {
          if (event.target === dialogRef.current) setShareOpen(false);
        }}
        ref={dialogRef}
      >
        <div className="etw-share-shell">
          <div className="etw-share-header">
            <div className="etw-share-title-wrap">
              <p className="etw-share-eyebrow">Share writing</p>
              <h2 className="etw-share-title">{title}</h2>
            </div>
            <button
              aria-label="Close share dialog"
              className="share-modal-close"
              onClick={() => setShareOpen(false)}
              type="button"
            >
              ×
            </button>
          </div>

          <div className="etw-share-tabs-wrap">
            <div aria-label="Share format" className="etw-share-tabs" role="tablist">
              {(
                [
                  { id: "link", label: "Share link", icon: <LinkIcon /> },
                  { id: "qr", label: "QR card", icon: <QrIcon /> },
                ] as const
              ).map((tab) => {
                const active = shareMode === tab.id;
                return (
                  <button
                    aria-controls={`share-panel-${tab.id}`}
                    aria-selected={active}
                    className={`etw-share-tab${active ? " is-active" : ""}`}
                    id={`share-tab-${tab.id}`}
                    key={tab.id}
                    onClick={() => {
                      setShareMode(tab.id);
                      setShareNote("");
                    }}
                    onKeyDown={onTabKeyDown}
                    ref={(el) => {
                      tabRefs.current[tab.id] = el;
                    }}
                    role="tab"
                    tabIndex={active ? 0 : -1}
                    type="button"
                  >
                    {tab.icon}
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="etw-share-body">
            {shareMode === "link" ? (
              <div
                aria-labelledby="share-tab-link"
                className="etw-share-link-panel"
                id="share-panel-link"
                role="tabpanel"
              >
                <label className="etw-share-field-label" htmlFor="share-writing-url">
                  Page link
                </label>
                <div className="etw-share-url-row">
                  <input
                    className="etw-share-url-input"
                    id="share-writing-url"
                    onFocus={(e) => e.currentTarget.select()}
                    readOnly
                    type="text"
                    value={shareUrl}
                  />
                  <button
                    className={`etw-share-copy-btn${copied ? " is-copied" : ""}`}
                    onClick={() => void copyLink()}
                    type="button"
                  >
                    {copied ? <CheckIcon /> : <CopyIcon />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>

                <div className={`etw-share-quick-grid${canNativeShare ? " has-two" : ""}`}>
                  <a
                    className="etw-share-outline-btn"
                    href={whatsappHref}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <ChatIcon />
                    Share on WhatsApp
                  </a>
                  {canNativeShare && (
                    <button
                      className="etw-share-outline-btn"
                      onClick={() => void nativeShare()}
                      type="button"
                    >
                      <ShareIcon />
                      More options…
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div
                aria-labelledby="share-tab-qr"
                className="etw-share-qr-panel"
                id="share-panel-qr"
                role="tabpanel"
              >
                <div className="etw-share-qr-frame">
                  {qrCard ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      alt={`EndtimeWitness QR card for ${title}`}
                      className="etw-share-qr-img"
                      src={qrCard.dataUrl}
                    />
                  ) : qrError ? (
                    <div className="etw-share-qr-error">
                      <p>Unable to generate QR card.</p>
                      <button
                        className="etw-share-outline-btn"
                        onClick={() => {
                          setShareNote("");
                          setQrRetry((n) => n + 1);
                        }}
                        type="button"
                      >
                        Try again
                      </button>
                    </div>
                  ) : (
                    <div className="etw-share-qr-loading">Preparing QR card…</div>
                  )}
                </div>

                <div className="etw-share-qr-actions">
                  <button
                    className="etw-share-primary-btn"
                    disabled={!qrCard}
                    onClick={() => void shareQrToWhatsApp()}
                    type="button"
                  >
                    <ChatIcon />
                    Share QR card on WhatsApp
                  </button>
                  <div className="etw-share-quick-grid has-two">
                    <button
                      className="etw-share-outline-btn"
                      disabled={!qrCard}
                      onClick={downloadQr}
                      type="button"
                    >
                      <DownloadIcon />
                      Download PNG
                    </button>
                    <button
                      className="etw-share-outline-btn"
                      onClick={() => void copyLink()}
                      type="button"
                    >
                      {copied ? <CheckIcon /> : <CopyIcon />}
                      {copied ? "Copied" : "Copy link"}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {shareNote && (
              <p className="etw-share-note" role="status">
                {shareNote}
              </p>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}
