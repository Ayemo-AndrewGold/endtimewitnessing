"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const slides = [
  {
    src: "/images/figma/hills-at-first-light.png",
    alt: "Rolling hills and a winding path in the first light of morning",
  },
  {
    src: "/images/coastal-path.png",
    alt: "A quiet path along the coast",
  },
  {
    src: "/images/attention-desk.png",
    alt: "An open Bible and journal in a peaceful reading space",
  },
  {
    src: "/images/quiet-room.png",
    alt: "A warm, quiet room set aside for reading and reflection",
  },
  {
    src: "https://images.unsplash.com/photo-1470770841072-f978cf4d019e?auto=format&fit=crop&w=1600&q=85",
    alt: "A still mountain lake surrounded by green hills",
  },
];

export function HeroCarousel() {
  const [slideState, setSlideState] = useState({ current: 0, previous: 0 });
  const activeSlide = slideState.current;
  const [interactionPaused, setInteractionPaused] = useState(false);

  useEffect(() => {
    if (interactionPaused) return;
    const timer = window.setInterval(() => {
      setSlideState(({ current }) => ({ current: (current + 1) % slides.length, previous: current }));
    }, 4000);
    return () => window.clearInterval(timer);
  }, [interactionPaused]);

  return (
    <div
      className="welcome-photograph hero-carousel"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setInteractionPaused(false);
      }}
      onFocus={() => setInteractionPaused(true)}
      onMouseEnter={() => setInteractionPaused(true)}
      onMouseLeave={() => setInteractionPaused(false)}
      role="region"
      aria-label="Featured faith and reflection images"
      aria-roledescription="carousel"
    >
      {slides.map((slide, index) => (index === activeSlide || index === slideState.previous || index === (activeSlide + 1) % slides.length) && (
        <Image
          key={slide.src}
          alt={slide.alt}
          className={`hero-carousel-image${index === activeSlide ? " is-active" : ""}`}
          fill
          priority={index === 0}
          sizes="(max-width: 760px) 100vw, 55vw"
          src={slide.src}
          unoptimized={slide.src.startsWith("https://")}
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
