"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const slides = [
  { src: "/images/hero-coastal-sunrise.webp", alt: "Golden sunrise breaking over a misty green coastline and calm sea" },
  { src: "/images/hero-study-desk.webp", alt: "An open journal and ceramic mug of tea on a sunlit wooden desk beside a window" },
  { src: "/images/hero-hillside-path.webp", alt: "A winding footpath leading through golden-green hills toward misty mountains at dawn" },
];

export function HeroCarousel() {
  const [slideState, setSlideState] = useState({ current: 0, previous: 0 });
  const [interactionPaused, setInteractionPaused] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [manualAnnouncement, setManualAnnouncement] = useState("");
  const activeSlide = slideState.current;

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (userPaused || interactionPaused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setSlideState(({ current }) => ({ current: (current + 1) % slides.length, previous: current }));
    }, 4000);
    return () => window.clearInterval(timer);
  }, [userPaused, interactionPaused, reducedMotion]);

  function selectSlide(index: number) {
    setSlideState(({ current }) => ({ current: index, previous: current }));
    setManualAnnouncement(`Showing slide ${index + 1} of ${slides.length}: ${slides[index].alt}`);
  }

  return (
    <div className="hero-media-column">
      <div
        className="hero-carousel-frame"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) setInteractionPaused(false);
        }}
        onFocus={() => setInteractionPaused(true)}
        onMouseEnter={() => setInteractionPaused(true)}
        onMouseLeave={() => setInteractionPaused(false)}
        role="region"
        aria-label="Hope, truth and life"
        aria-roledescription="carousel"
      >
        <div className="welcome-photograph hero-carousel hero-carousel-headlines">
          {slides.map((slide, index) => (
            <Image
              key={slide.src}
              alt={slide.alt}
              className={`hero-carousel-image${index === activeSlide ? " is-active" : ""}`}
              fill
              priority={index === 0}
              sizes="(max-width: 760px) 100vw, 55vw"
              src={slide.src}
              aria-hidden={index !== activeSlide}
            />
          ))}
        </div>
        <div className="hero-carousel-controls" aria-label="Carousel controls">
          <button
            aria-label={userPaused ? "Play slide rotation" : "Pause slide rotation"}
            aria-pressed={userPaused}
            className="hero-carousel-pause"
            onClick={() => setUserPaused((current) => !current)}
            type="button"
          >
            {userPaused ? (
              <svg aria-hidden="true" fill="currentColor" height="12" viewBox="0 0 16 16" width="12">
                <path d="M4 2.5v11l9-5.5L4 2.5Z" />
              </svg>
            ) : (
              <svg aria-hidden="true" fill="currentColor" height="12" viewBox="0 0 16 16" width="12">
                <rect height="11" rx="1" width="3.5" x="3.25" y="2.5" />
                <rect height="11" rx="1" width="3.5" x="9.25" y="2.5" />
              </svg>
            )}
          </button>
          <div className="hero-carousel-dots" aria-label="Choose a slide">
            {slides.map((slide, index) => (
              <button
                key={slide.src}
                aria-label={`Show image ${index + 1} of ${slides.length}`}
                aria-current={index === activeSlide ? "true" : undefined}
                className={index === activeSlide ? "is-active" : ""}
                onClick={() => selectSlide(index)}
                type="button"
              />
            ))}
          </div>
        </div>
        <p aria-live="polite" className="sr-only">
          {manualAnnouncement}
        </p>
      </div>

      <aside className="hero-verse-card" aria-label="Verse for the journey">
        <p className="welcome-scripture-label">Verse for the journey</p>
        <blockquote className="hero-verse-text">“And this gospel of the kingdom shall be preached in all the world for a witness unto all nations; and then shall the end come.”</blockquote>
        <cite>Matthew 24:14&nbsp; · &nbsp;KJV</cite>
      </aside>
    </div>
  );
}
