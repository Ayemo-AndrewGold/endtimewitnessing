"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";

type Option = { value: string; label: string; style?: CSSProperties };

export function EditorMenu({ label, value, options, onChange, compact = false }: {
  label: string;
  value: string;
  options: readonly Option[];
  onChange: (value: string) => void;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const selected = options.find((option) => option.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    function dismiss(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);

  function handleKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape" && open) {
      event.preventDefault(); setOpen(false); trigger.current?.focus(); return;
    }
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    event.preventDefault();
    if (!open) {
      setOpen(true);
      requestAnimationFrame(() => root.current?.querySelector<HTMLButtonElement>('[role="option"][aria-selected="true"]')?.focus());
      return;
    }
    const items = Array.from(root.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') || []);
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const next = (current + (event.key === "ArrowDown" ? 1 : -1) + items.length) % items.length;
    items[next]?.focus();
  }

  return <div className={`editor-menu${compact ? " editor-menu-compact" : ""}`} ref={root}
    onKeyDown={handleKey} onBlur={(event) => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
    }}>
    <button type="button" ref={trigger} className="editor-menu-trigger" aria-label={`${label}: ${selected?.label || ""}`}
      aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined}
      onMouseDown={(event) => event.preventDefault()} onClick={() => setOpen(!open)}>
      <span>{selected?.label || label}</span><span aria-hidden="true">⌄</span>
    </button>
    {open && <div id={id} className="editor-menu-options" role="listbox" aria-label={label}>
      {options.map((option) => <button type="button" role="option" aria-selected={option.value === value}
        key={option.value} style={option.style} onMouseDown={(event) => event.preventDefault()}
        onClick={() => { onChange(option.value); setOpen(false); trigger.current?.focus({ preventScroll: true }); }}>
        {option.label}
      </button>)}
    </div>}
  </div>;
}