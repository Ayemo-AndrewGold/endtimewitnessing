"use client";

import { useLayoutEffect, useRef } from "react";
import { fontStack, readEditorRuns, readRichText, richEditorHtml, writeRichText } from "@/lib/rich-text";

export function RichBlockEditor({
  value, index, placeholder, fontFamily, onChange, onFocus,
}: {
  value: string;
  index: number;
  placeholder: string;
  fontFamily: string;
  onChange: (value: string) => void;
  onFocus: (index: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const lastValue = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (ref.current && value !== lastValue.current) {
      ref.current.innerHTML = richEditorHtml(readRichText(value));
      lastValue.current = value;
    }
  }, [value]);

  function sync() {
    if (!ref.current) return;
    const doc = readRichText(value);
    const next = writeRichText({ ...doc, runs: readEditorRuns(ref.current) });
    lastValue.current = next;
    onChange(next);
  }

  return (
    <div
      ref={ref}
      className="rich-block-input"
      data-rich-editor={index}
      data-heading-level={readRichText(value).headingLevel}
      data-placeholder={placeholder}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={`Article block ${index + 1}`}
      aria-multiline="true"
      style={{ fontFamily: fontStack(readRichText(value).font) || fontFamily, textAlign: readRichText(value).align, fontSize: readRichText(value).size }}
      onFocus={() => onFocus(index)}
      onInput={sync}
      onPaste={(event) => {
        event.preventDefault();
        document.execCommand("insertText", false, event.clipboardData.getData("text/plain"));
        sync();
      }}
    />
  );
}
