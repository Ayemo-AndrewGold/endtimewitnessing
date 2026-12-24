"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { API_BASE_URL } from "@/lib/api";

type MediaImageProps = {
  src: string;
  alt: string;
  className?: string;
  sizes: string;
  loading?: "eager" | "lazy";
  hideOnError?: boolean;
};

export function MediaImage(props: MediaImageProps) {
  return <MediaImageLoader key={props.src} {...props} />;
}

function MediaImageLoader({ src, alt, className = "", sizes, loading = "lazy", hideOnError = false }: MediaImageProps) {
  const canOptimize = process.env.NODE_ENV === "production" &&
    (src.startsWith(`${API_BASE_URL}/uploads/`) || src.startsWith("/images/"));
  const [mode, setMode] = useState<"optimized" | "direct" | "failed">(canOptimize ? "optimized" : "direct");
  const [loaded, setLoaded] = useState(false);
  const imageRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const image = imageRef.current;
    if (!image || loaded || mode === "failed") return;
    let timer: number | undefined;
    const start = () => {
      timer = window.setTimeout(() => setMode((current) => current === "optimized" ? "direct" : "failed"), 20000);
    };
    let observer: IntersectionObserver | undefined;
    if (loading === "lazy" && "IntersectionObserver" in window) {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) { observer?.disconnect(); start(); }
      }, { rootMargin: "200px" });
      observer.observe(image);
    } else start();
    return () => { observer?.disconnect(); if (timer !== undefined) window.clearTimeout(timer); };
  }, [loaded, loading, mode]);

  const onError = () => setMode((current) => current === "optimized" ? "direct" : "failed");
  if (mode === "failed") {
    if (hideOnError) return null;
    return <span className={`${className} media-image-unavailable`} role="img" aria-label={alt ? `Image unavailable: ${alt}` : "Image unavailable"}>
      <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="m4 17 5-5 4 4 3-3 4 4" />
      </svg>
      <span>Image unavailable</span>
    </span>;
  }
  if (mode === "optimized") {
    return <Image ref={imageRef} src={src} alt={alt} className={className} width={1600} height={900} sizes={sizes}
      loading={loading} onLoad={() => setLoaded(true)} onError={onError} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={imageRef} src={src} alt={alt} className={className} loading={loading} decoding="async"
    onLoad={() => setLoaded(true)} onError={onError} />;
}
