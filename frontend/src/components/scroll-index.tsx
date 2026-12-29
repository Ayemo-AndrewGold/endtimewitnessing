"use client";

import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";

function markTicks(ticks: (HTMLButtonElement | null)[], active: number) {
  ticks.forEach((tick, i) => {
    if (!tick) return;
    let state = "ahead";
    if (i === active) state = "current";
    else if (i < active) state = "passed";
    tick.dataset.state = state;
    tick.tabIndex = i === Math.max(active, 0) ? 0 : -1;
    if (i === active) tick.setAttribute("aria-current", "location");
    else tick.removeAttribute("aria-current");
  });
}

export interface ScrollIndexProps {
  children: ReactNode;
  selector?: string;
  offset?: number;
}

interface Section {
  el: HTMLElement;
  text: string;
  level: number;
  at: number;
  pos: number;
}

const RAIL = 280;
const SWELL = 1.6;
const REACH = 26;
const SNAP = 18;
const FLASH = 1100;

function easeInOut(t: number) {
  return t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2;
}

function truncateLabel(raw: string, max = 44): string {
  const clean = raw.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

function pickFallbackLandmarks(elements: HTMLElement[], maxCount = 7): HTMLElement[] {
  const valid = elements.filter((el) => (el.textContent?.trim().length ?? 0) > 0);
  if (valid.length < 2) return [];
  if (valid.length <= maxCount) return valid;

  const chosen = new Set<number>([0, valid.length - 1]);
  valid.forEach((el, idx) => {
    if (el.tagName === "BLOCKQUOTE" && chosen.size < maxCount) chosen.add(idx);
  });
  const step = (valid.length - 1) / (maxCount - 1);
  for (let i = 0; i < maxCount && chosen.size < maxCount; i++) {
    chosen.add(Math.round(i * step));
  }
  return Array.from(chosen)
    .sort((a, b) => a - b)
    .slice(0, maxCount)
    .map((idx) => valid[idx]);
}

export function ScrollIndex({
  children,
  selector = "#writing-body h1, #writing-body h2, #writing-body h3, #writing-body h4",
  offset = 128,
}: ScrollIndexProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLSpanElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const tickRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const [sections, setSections] = useState<
    { text: string; level: number; pos: number }[]
  >([]);

  const api = useRef<{
    jump: (index: number) => void;
    show: (index: number) => void;
    hide: () => void;
  }>({ jump: () => undefined, show: () => undefined, hide: () => undefined });

  useEffect(() => {
    const content = contentRef.current;
    if (!content) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let list: Section[] = [];
    let start = 0;
    let end = 1;
    let active = -1;
    let height = RAIL;
    let raf = 0;
    let tween = 0;
    let flashTimer = 0;
    let painted = false;
    let hover: number | null = null;
    let drag: {
      id: number;
      moved: boolean;
      y: number;
      t: number;
      v: number;
    } | null = null;
    const swell: number[] = [];

    const getScroll = () => window.scrollY;
    const setScroll = (value: number) => window.scrollTo(0, value);

    const measure = () => {
      const scroll = getScroll();
      const top = content.getBoundingClientRect().top + scroll;
      start = Math.max(top - offset, 0);
      end = Math.max(
        top + content.offsetHeight - window.innerHeight * 0.65,
        start + 1,
      );

      const matched = Array.from(content.querySelectorAll<HTMLElement>(selector));
      const targets =
        matched.length > 0
          ? matched
          : pickFallbackLandmarks(
              Array.from(
                content.querySelectorAll<HTMLElement>(
                  "#writing-body > p, #writing-body > blockquote",
                ),
              ),
            );
      const isFallback = matched.length === 0;

      list = targets.map((el) => {
        const at = Math.min(
          Math.max(el.getBoundingClientRect().top + scroll - offset, start),
          end,
        );
        const rawText = el.textContent?.trim() ?? "";
        const level = isFallback
          ? el.tagName === "BLOCKQUOTE"
            ? 2
            : 3
          : Number(el.tagName.slice(1)) || 2;
        return {
          el,
          text: isFallback ? truncateLabel(rawText) : rawText,
          level,
          at,
          pos: (at - start) / (end - start),
        };
      });
      height = railRef.current?.clientHeight || RAIL;
      setSections(list.map(({ text, level, pos }) => ({ text, level, pos })));
    };

    const fraction = () =>
      Math.min(Math.max((getScroll() - start) / (end - start), 0), 1);

    const nearest = (y: number) => {
      let best = -1;
      let distance = Number.POSITIVE_INFINITY;
      list.forEach((s, i) => {
        const d = Math.abs(s.pos * height - y);
        if (d < distance) {
          distance = d;
          best = i;
        }
      });
      return { index: best, distance };
    };

    const placeLabel = (index: number, visible: boolean) => {
      const label = labelRef.current;
      if (!label) return;
      const section = list[index];
      if (!section) {
        label.style.opacity = "0";
        return;
      }
      if (label.textContent !== section.text) {
        label.textContent = section.text;
      }
      label.style.transform = `translate3d(0, ${(section.pos * height).toFixed(1)}px, 0) translateY(-50%)`;
      label.style.opacity = visible ? "1" : "0";
    };

    const current = () => {
      const scroll = getScroll() + 2;
      let index = -1;
      for (let i = 0; i < list.length; i++) {
        if (list[i].at <= scroll) index = i;
      }
      return index;
    };

    const paint = () => {
      raf = 0;
      const head = headRef.current;
      const label = labelRef.current;
      if (!head || !label || list.length === 0) return;

      head.style.transform = `translate3d(0, ${(fraction() * height).toFixed(1)}px, 0)`;
      const now = current();
      if (now !== active) {
        active = now;
        markTicks(tickRefs.current, active);
        if (painted && hover === null && !drag && active >= 0) {
          placeLabel(active, true);
          window.clearTimeout(flashTimer);
          flashTimer = window.setTimeout(() => {
            if (hover === null && !drag) {
              label.style.opacity = "0";
            }
          }, FLASH);
        }
      }

      let moving = false;
      tickRefs.current.forEach((tick, i) => {
        if (!tick) return;
        const y = (list[i]?.pos ?? 0) * height;
        const target =
          hover === null || reduceMotion
            ? 1
            : 1 + SWELL * Math.exp(-((hover - y) ** 2) / (2 * REACH * REACH));
        const value = (swell[i] ?? 1) + (target - (swell[i] ?? 1)) * 0.35;
        swell[i] = Math.abs(value - target) < 0.005 ? target : value;
        moving ||= swell[i] !== target;
        tick.style.setProperty("--swell", swell[i].toFixed(3));
      });
      painted = true;
      if (moving) schedule();
    };

    function schedule() {
      if (!raf) raf = requestAnimationFrame(paint);
    }

    const stopTween = () => {
      cancelAnimationFrame(tween);
      tween = 0;
    };

    const scrollTo = (target: number) => {
      stopTween();
      const from = getScroll();
      const to = Math.max(target, 0);
      if (reduceMotion || Math.abs(to - from) < 2) {
        setScroll(to);
        return;
      }
      const duration = Math.min(
        Math.max(260 + Math.abs(to - from) * 0.12, 300),
        650,
      );
      const begin = performance.now();
      const step = (now: number) => {
        const t = Math.min((now - begin) / duration, 1);
        setScroll(from + (to - from) * easeInOut(t));
        tween = t < 1 ? requestAnimationFrame(step) : 0;
      };
      tween = requestAnimationFrame(step);
    };

    api.current = {
      jump: (index) => {
        const section = list[index];
        if (section) scrollTo(section.at);
      },
      show: (index) => {
        hover = (list[index]?.pos ?? 0) * height;
        placeLabel(index, true);
        schedule();
      },
      hide: () => {
        hover = null;
        placeLabel(-1, false);
        schedule();
      },
    };

    const railY = (event: PointerEvent) => {
      const rail = railRef.current;
      if (!rail) return 0;
      return Math.min(
        Math.max(event.clientY - rail.getBoundingClientRect().top, 0),
        height,
      );
    };

    const scrub = (y: number) =>
      setScroll(start + (y / height) * (end - start));

    const onDown = (event: PointerEvent) => {
      const rail = railRef.current;
      if (!rail || drag || event.button !== 0) return;
      event.preventDefault();
      rail.setPointerCapture(event.pointerId);
      stopTween();
      const y = railY(event);
      drag = { id: event.pointerId, moved: false, y, t: event.timeStamp, v: 0 };
      hover = y;
      rail.dataset.dragging = "";
      placeLabel(nearest(y).index, true);
      schedule();
    };

    const onMove = (event: PointerEvent) => {
      const y = railY(event);
      if (drag && event.pointerId === drag.id) {
        const dt = Math.max(event.timeStamp - drag.t, 1);
        drag.v = drag.v * 0.4 + ((y - drag.y) / dt) * 0.6;
        drag.moved ||= Math.abs(y - drag.y) > 3;
        drag.y = y;
        drag.t = event.timeStamp;
        if (drag.moved) scrub(y);
      } else if (event.pointerType !== "mouse") {
        return;
      }
      hover = y;
      placeLabel(nearest(y).index, true);
      schedule();
    };

    const onUp = (event: PointerEvent) => {
      const rail = railRef.current;
      if (!drag || event.pointerId !== drag.id) return;
      const { moved, y, v } = drag;
      drag = null;
      if (rail) delete rail.dataset.dragging;
      if (event.pointerType !== "mouse") {
        hover = null;
        placeLabel(-1, false);
      }
      const projected = moved ? y + v * 120 : y;
      const hit = nearest(projected);
      if (hit.index >= 0 && (!moved || hit.distance < SNAP)) {
        api.current.jump(hit.index);
      }
      schedule();
    };

    const onLeave = () => {
      if (drag) return;
      hover = null;
      placeLabel(-1, false);
      schedule();
    };

    const onScroll = () => schedule();
    const onInput = () => stopTween();

    measure();
    paint();

    const resize = new ResizeObserver(() => {
      measure();
      schedule();
    });
    resize.observe(content);

    const rail = railRef.current;
    if (rail) resize.observe(rail);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure, { passive: true });
    window.addEventListener("wheel", onInput, { passive: true });
    window.addEventListener("touchstart", onInput, { passive: true });
    rail?.addEventListener("pointerdown", onDown);
    rail?.addEventListener("pointermove", onMove);
    rail?.addEventListener("pointerup", onUp);
    rail?.addEventListener("pointercancel", onUp);
    rail?.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      stopTween();
      window.clearTimeout(flashTimer);
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      window.removeEventListener("wheel", onInput);
      window.removeEventListener("touchstart", onInput);
      rail?.removeEventListener("pointerdown", onDown);
      rail?.removeEventListener("pointermove", onMove);
      rail?.removeEventListener("pointerup", onUp);
      rail?.removeEventListener("pointercancel", onUp);
      rail?.removeEventListener("pointerleave", onLeave);
    };
  }, [selector, offset]);

  const onTickKey = (index: number, event: KeyboardEvent) => {
    let next = index;
    if (event.key === "ArrowDown") {
      next = Math.min(index + 1, sections.length - 1);
    } else if (event.key === "ArrowUp") {
      next = Math.max(index - 1, 0);
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = sections.length - 1;
    } else {
      return;
    }
    event.preventDefault();
    tickRefs.current.forEach((tick, i) => {
      if (tick) tick.tabIndex = i === next ? 0 : -1;
    });
    tickRefs.current[next]?.focus();
  };

  return (
    <div
      className={`scroll-index-layout${sections.length > 0 ? " has-index" : ""}`}
    >
      <div className="scroll-index-content" ref={contentRef}>
        {children}
      </div>

      <nav
        aria-hidden={sections.length === 0 || undefined}
        aria-label="Article sections"
        className={`scroll-index-nav${sections.length === 0 ? " is-empty" : ""}`}
      >
        <div className="scroll-index-rail" ref={railRef}>
          {sections.map((section, index) => (
            <button
              aria-label={section.text}
              className={`scroll-index-tick${section.level <= 2 ? " is-major" : ""}`}
              data-state="ahead"
              key={`${index}-${section.text}`}
              onBlur={() => api.current.hide()}
              onClick={(event) => {
                if (event.detail === 0) api.current.jump(index);
              }}
              onFocus={() => api.current.show(index)}
              onKeyDown={(event) => onTickKey(index, event)}
              ref={(el) => {
                tickRefs.current[index] = el;
              }}
              style={{ top: `${(section.pos * 100).toFixed(3)}%` }}
              tabIndex={index === 0 ? 0 : -1}
              type="button"
            >
              <span aria-hidden="true" />
            </button>
          ))}

          <span aria-hidden="true" className="scroll-index-head" ref={headRef} />
          <span aria-hidden="true" className="scroll-index-label" ref={labelRef} />
        </div>
      </nav>
    </div>
  );
}
