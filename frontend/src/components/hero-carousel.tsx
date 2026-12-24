"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const slides = [
  { src: "/images/witnesshope.jpg", alt: "Hope for a New Morning — a coastal sunrise" },
  { src: "/images/witnesstruth.jpg", alt: "Find Truth in the Quiet — a journal beside a sunlit window" },
  { src: "/images/witnessLife.jpg", alt: "A Way Forward in Life — a path through golden hills" },
];

export function HeroCarousel() {
  const [slideState, setSlideState] = useState({ current: 0, previous: 0 });
  const [interactionPaused, setInteractionPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const activeSlide = slideState.current;

  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (interactionPaused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setSlideState(({ current }) => ({ current: (current + 1) % slides.length, previous: current }));
    }, 4000);
    return () => window.clearInterval(timer);
  }, [interactionPaused, reducedMotion]);

  return (
    <div
      className="welcome-photograph hero-carousel hero-carousel-headlines"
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
      <div className="welcome-scripture-inset hero-verse">
        <p className="welcome-scripture-label">Verse for the journey</p>
        <blockquote className="hero-verse-text">“And this gospel of the kingdom shall be preached in all the world for a witness unto all nations; and then shall the end come”</blockquote>
        <span>Matthew 24:14&nbsp; · &nbsp;KJV</span>
      </div>
      <div className="hero-carousel-controls" aria-label="Carousel controls">
        <div className="hero-carousel-dots" aria-label="Choose a slide">
          {slides.map((slide, index) => (
            <button
              key={slide.src}
              aria-label={`Show image ${index + 1} of ${slides.length}`}
              aria-current={index === activeSlide ? "true" : undefined}
              className={index === activeSlide ? "is-active" : ""}
              onClick={() => setSlideState(({ current }) => ({ current: index, previous: current }))}
              type="button"
            />
          ))}
        </div>
      </div>
    </div>
  );
}