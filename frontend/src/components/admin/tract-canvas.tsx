"use client";

import { useEffect, useRef, useState } from "react";
import { EditorMenu } from "@/components/admin/editor-menu";
import { RichBlockEditor } from "@/components/admin/rich-block-editor";
import { RichMedia } from "@/components/rich-content";
import { FONT_SIZES, WRITING_FONTS, fontStack, readRichText, safeFont, safeUrl, writeRichText, type RichDocument } from "@/lib/rich-text";
import type { BlockType, TractBlock } from "@/lib/tracts";

const BLOCK_TYPES: { value: BlockType; label: string; placeholder: string }[] = [
  { value: "paragraph", label: "Paragraph", placeholder: "Start writing…" },
  { value: "heading", label: "Heading", placeholder: "Section heading…" },
  { value: "quote", label: "Quote / Scripture", placeholder: "Quote or Scripture verse…" },
  { value: "list-item", label: "Bullet point", placeholder: "List item…" },
];
const MARKS = [
  ["Bold", "B", "bold"], ["Italic", "I", "italic"],
  ["Underline", "U", "underline"], ["Strikethrough", "S", "strikeThrough"],
  ["Inline code", "</>", "code"], ["Superscript", "x²", "superscript"],
  ["Subscript", "x₂", "subscript"],
] as const;
type MediaKind = NonNullable<RichDocument["media"]>["kind"];
type InsertKind = "link" | "button" | MediaKind;

export function TractCanvas({ blocks, onChange, onUploadImage }: {
  blocks: TractBlock[];
  onChange: (next: TractBlock[]) => void;
  onUploadImage: (file: File) => Promise<string>;
}) {
  const root = useRef<HTMLDivElement>(null);
  const selection = useRef<Range | null>(null);
  const activeEditor = useRef<HTMLElement | null>(null);
  const [active, setActive] = useState(0);
  const activeIndex = useRef(0);
  function activate(index: number) { activeIndex.current = index; setActive(index); }
  const [activeMarks, setActiveMarks] = useState<Record<string, boolean>>({});
  const [selectedText, setSelectedText] = useState(false);
  const [selectionFormat, setSelectionFormat] = useState<{ font?: string; size?: number }>({});
  const [panel, setPanel] = useState<InsertKind | null>(null);
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  function refreshMarks() {
    const current = window.getSelection();
    const node = current?.anchorNode;
    const element = node?.nodeType === Node.ELEMENT_NODE ? node as Element : node?.parentElement;
    const editor = element?.closest<HTMLElement>("[data-rich-editor]");
    if (!editor || !root.current?.contains(editor)) return;
    const marks: Record<string, boolean> = {};
    for (const [, , cmd] of MARKS) {
      marks[cmd] = cmd === "code"
        ? !!element?.closest("code")
        : document.queryCommandState(cmd);
    }
    setActiveMarks(marks);
  }

  useEffect(() => {
    function capture() {
      const current = window.getSelection();
      if (!current?.rangeCount) return;
      const node = current.anchorNode;
      const element = node?.nodeType === Node.ELEMENT_NODE ? node as Element : node?.parentElement;
      const editor = element?.closest<HTMLElement>("[data-rich-editor]");
      if (editor && document.activeElement === editor && Number(editor.dataset.richEditor) === activeIndex.current && root.current?.contains(editor)) {
        selection.current = current.getRangeAt(0).cloneRange();
        setSelectedText(!current.isCollapsed);
        let ancestor = element as HTMLElement | null;
        const format: { font?: string; size?: number } = {};
        while (ancestor && ancestor !== editor) {
          format.font ||= safeFont(ancestor.style.fontFamily.replace(/["']/g, "").split(",")[0].trim());
          const size = Number.parseInt(ancestor.style.fontSize, 10);
          if ((FONT_SIZES as readonly number[]).includes(size)) format.size ||= size;
          ancestor = ancestor.parentElement;
        }
        setSelectionFormat(format);
        activeEditor.current = editor;

        refreshMarks();
      }
    }
    document.addEventListener("selectionchange", capture);
    return () => document.removeEventListener("selectionchange", capture);
  }, []);

  function update(index: number, patch: Partial<TractBlock>) {
    onChange(blocks.map((block, i) => i === index ? { ...block, ...patch } : block));
  }
  function focusEditor() {
    let editor = activeEditor.current;
    if (!editor?.isConnected) editor = root.current?.querySelector<HTMLElement>(`[data-rich-editor="${Math.min(active, blocks.length - 1)}"]`) || null;
    if (!editor) return null;
    const current = window.getSelection();
    const saved = selection.current?.cloneRange();
    if (document.activeElement !== editor) editor.focus({ preventScroll: true });
    if (current && saved && editor.contains(saved.commonAncestorContainer)) {
      current.removeAllRanges();
      current.addRange(saved);
    }
    return editor;
  }
  function command(name: string, value?: string) {
    const editor = focusEditor();
    if (!editor) { setMessage("Select a writing block first."); return; }
    if (name === "code") {
      const current = window.getSelection();
      const anchor = current?.anchorNode;
      const element = anchor?.nodeType === Node.ELEMENT_NODE ? anchor as Element : anchor?.parentElement;
      const existingCode = element?.closest("code");
      if (existingCode && editor.contains(existingCode)) {
        const last = existingCode.lastChild;
        existingCode.replaceWith(...Array.from(existingCode.childNodes));
        if (last && current) {
          const caret = document.createRange();
          caret.setStartAfter(last);
          caret.collapse(true);
          current.removeAllRanges();
          current.addRange(caret);
        }
      } else {
      if (!current?.rangeCount || current.isCollapsed) { setMessage("Select words to format as code."); return; }
      const range = current.getRangeAt(0);
      const code = document.createElement("code");
      code.appendChild(range.extractContents());
      range.insertNode(code);
      range.selectNodeContents(code);
      current.removeAllRanges();
      current.addRange(range);
      }
    } else {
      document.execCommand(name, false, value);
    }
    const currentSelection = window.getSelection();
    if (currentSelection?.rangeCount && editor.contains(currentSelection.getRangeAt(0).commonAncestorContainer)) {
      selection.current = currentSelection.getRangeAt(0).cloneRange();
    }
    editor.dispatchEvent(new Event("input", { bubbles: true }));
    refreshMarks();
    setMessage("");
  }
  function applyTypography(kind: "font" | "size", value: string) {
    const index = activeIndex.current;
    const block = blocks[index];
    if (!block) return;
    const doc = readRichText(block.text);
    if (doc.media || doc.divider) { setMessage("Choose a text block first."); return; }
    const font = kind === "font" ? safeFont(value) : undefined;
    const size = kind === "size" && value ? Number(value) : undefined;
    if (size !== undefined && !(FONT_SIZES as readonly number[]).includes(size)) return;
    const saved = selection.current;
    if (saved && !saved.collapsed && activeEditor.current?.contains(saved.commonAncestorContainer)) {
      const editor = focusEditor();
      const current = window.getSelection();
      if (!editor || !current?.rangeCount || current.isCollapsed) return;
      const range = current.getRangeAt(0);
      const fragment = range.extractContents();
      fragment.querySelectorAll<HTMLElement>("*").forEach((node) => {
        if (kind === "font") node.style.removeProperty("font-family");
        else node.style.removeProperty("font-size");
      });
      const span = document.createElement("span");
      if (kind === "font") span.style.fontFamily = font || doc.font || "inherit";
      else span.style.fontSize = size ? `${size}px` : doc.size ? `${doc.size}px` : "inherit";
      span.appendChild(fragment);
      range.insertNode(span);
      range.selectNodeContents(span);
      current.removeAllRanges(); current.addRange(range);
      selection.current = range.cloneRange();
      editor.dispatchEvent(new Event("input", { bubbles: true }));
    } else {
      update(index, { text: writeRichText({ ...doc, ...(kind === "font" ? { font } : { size }) }) });
    }
    setMessage("");
  }
  function addBlock(type: BlockType, text = "", after?: number) {
    const at = after === undefined ? blocks.length : after + 1;
    onChange([...blocks.slice(0, at), { type, text }, ...blocks.slice(at)]);
    if (!text.startsWith("[[ETW-RICH-1]]")) {
      requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-rich-editor="${at}"]`)?.focus());
    }
  }
  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }
  function remove(index: number) {
    onChange(blocks.length === 1 ? [{ type: "paragraph", text: "" }] : blocks.filter((_, i) => i !== index));
    selection.current = null;
    activeEditor.current = null;
    activate(0);
  }
  function setBlockStyle(style: string) {
    const index = activeIndex.current;
    const block = blocks[index];
    if (!block || readRichText(block.text).media) return;
    const doc = readRichText(block.text);
    const next: RichDocument = { ...doc, numbered: undefined, headingLevel: undefined, quoteStyle: undefined, divider: undefined, button: undefined };
    let type: BlockType = "paragraph";
    if (style.startsWith("heading-")) {
      type = "heading";
      next.headingLevel = Number(style.slice(8)) as RichDocument["headingLevel"];
    } else if (["quote", "pull", "callout"].includes(style)) {
      type = "quote";
      next.quoteStyle = style === "quote" ? "block" : style as "pull" | "callout";
    } else if (style === "bullets" || style === "numbered") {
      type = "list-item";
      next.numbered = style === "numbered" || undefined;
    }
    update(index, { type, text: writeRichText(next) });
  }
  function align(value: RichDocument["align"]) {
    const index = activeIndex.current;
    const block = blocks[index];
    if (!block || readRichText(block.text).media) return;
    update(index, { text: writeRichText({ ...readRichText(block.text), align: value }) });
  }
  function openPanel(kind: InsertKind) {
    setUrl(""); setLabel(""); setMessage(""); setPanel(panel === kind ? null : kind);
  }
  function insert() {
    if (!panel) return;
    const valid = safeUrl(url, panel !== "link" && panel !== "button");
    if (!valid) { setMessage("Enter a valid URL."); return; }
    if (panel === "link") {
      if (!selection.current || selection.current.collapsed) { setMessage("Select the words you want to link first."); return; }
      command("createLink", valid);
    } else if (panel === "button") {
      if (!label.trim()) { setMessage("Enter button text."); return; }
      addBlock("paragraph", writeRichText({ runs: [{ text: label.trim(), href: valid }], button: true }), active);
    } else {
      addBlock("paragraph", writeRichText({ runs: [], media: { kind: panel, url: valid, label: label.trim() } }), active);
    }
    setPanel(null); setMessage("");
  }
  const keepSelection = (event: React.MouseEvent) => event.preventDefault();
  const activeBlock = blocks[active];
  const activeDoc = activeBlock ? readRichText(activeBlock.text) : null;
  const styleValue = activeBlock?.type === "heading" ? `heading-${activeDoc?.headingLevel || 2}`
    : activeBlock?.type === "quote" ? activeDoc?.quoteStyle === "pull" || activeDoc?.quoteStyle === "callout" ? activeDoc.quoteStyle : "quote"
    : activeBlock?.type === "list-item" ? activeDoc?.numbered ? "numbered" : "bullets" : "paragraph";

  return (
    <div className="canvas-root" ref={root} onKeyUp={refreshMarks} onInput={refreshMarks}>
      <div className="rich-toolbar" aria-label="Article formatting tools">
        <div className="rich-tool-group">
          <button type="button" title="Undo" aria-label="Undo" onMouseDown={keepSelection} onClick={() => command("undo")}>↶</button>
          <button type="button" title="Redo" aria-label="Redo" onMouseDown={keepSelection} onClick={() => command("redo")}>↷</button>
        </div>
        <div className="rich-tool-group">
          <EditorMenu label="Block style" value={styleValue} onChange={setBlockStyle} options={[
            { value: "paragraph", label: "Normal text" },
            ...[1, 2, 3, 4, 5, 6].map((level) => ({ value: `heading-${level}`, label: `Heading ${level}` })),
            { value: "quote", label: "Block quote" }, { value: "pull", label: "Pull quote" },
            { value: "callout", label: "Callout" }, { value: "bullets", label: "Bulleted list" },
            { value: "numbered", label: "Numbered list" },
          ]} />
        </div>
        <div className="rich-tool-group">
          {MARKS.map(([title, icon, cmd]) => (
            <button key={cmd} type="button" title={title} aria-label={title} aria-pressed={!!activeMarks[cmd]}
              className={`rich-mark-${cmd}${activeMarks[cmd] ? " is-active" : ""}`}
              onMouseDown={keepSelection} onClick={() => command(cmd)}>{icon}</button>
          ))}
        </div>
        <div className="rich-tool-group">
          <label className="rich-color-tool" title="Text color">A<input aria-label="Text color" type="color" defaultValue="#285735" onChange={(event) => command("foreColor", event.target.value)} /></label>
          <label className="rich-color-tool" title="Highlight">▰<input aria-label="Highlight color" type="color" defaultValue="#ffe08a" onChange={(event) => command("hiliteColor", event.target.value)} /></label>
          <button type="button" title="Clear formatting" aria-label="Clear formatting" onMouseDown={keepSelection} onClick={() => command("removeFormat")}>Tx</button>
        </div>
        <div className="rich-tool-group">
          {([["link", "Link"], ["image", "Image"], ["audio", "Audio"], ["video", "Video"], ["button", "Button"]] as const).map(([kind, title]) => (
            <button type="button" key={kind} onMouseDown={keepSelection} onClick={() => openPanel(kind)}>{title}</button>
          ))}
        </div>
        <button type="button" className="composer-tool-button" onMouseDown={keepSelection}
          onClick={() => addBlock("paragraph", writeRichText({ runs: [], divider: true }), active)}>Divider</button>
        <div className="rich-tool-group">
          <EditorMenu label="Text alignment" value={activeDoc?.align || "left"}
            onChange={(value) => align(value as RichDocument["align"])}
            options={[{ value: "left", label: "Align left" }, { value: "center", label: "Center" },
              { value: "right", label: "Align right" }, { value: "justify", label: "Justify" }]} />
        </div>
        <div className="composer-font-control">
          <span>Font</span>
          <EditorMenu label="Font" value={selectedText ? selectionFormat.font || "" : activeDoc?.font || ""}
            onChange={(value) => applyTypography("font", value)}
            options={[{ value: "", label: selectedText ? "Selection font" : "Site default" },
              ...WRITING_FONTS.map((font) => ({ value: font, label: font, style: { fontFamily: fontStack(font) } }))]} />
        </div>
        <div className="composer-font-control">
          <span>Text size</span>
          <EditorMenu label="Text size" value={String(selectedText ? selectionFormat.size || "" : activeDoc?.size || "")}
            onChange={(value) => applyTypography("size", value)}
            options={[{ value: "", label: selectedText ? "Selection size" : "Default" },
              ...FONT_SIZES.map((size) => ({ value: String(size), label: `${size} px` }))]} />
        </div>
      </div>
      {panel && <form className="rich-insert-panel" onSubmit={(event) => { event.preventDefault(); insert(); }}>
        <strong>{panel === "link" ? "Link selected text" : `Insert ${panel}`}</strong>
        <input aria-label="URL" placeholder="https://…" value={url} onChange={(event) => setUrl(event.target.value)} required />
        {panel === "image" && <label className="rich-upload-label">
          {uploading ? "Uploading…" : "Upload image"}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/avif" disabled={uploading}
            onChange={async (event) => {
              const file = event.target.files?.[0];
              if (!file) return;
              setUploading(true); setMessage("");
              try { setUrl(await onUploadImage(file)); }
              catch (error) { setMessage(error instanceof Error ? error.message : "Image upload failed."); }
              finally { setUploading(false); }
            }} />
        </label>}
        {panel !== "link" && <input aria-label="Caption or button text" placeholder={panel === "button" ? "Button text" : "Caption or description"} value={label} onChange={(event) => setLabel(event.target.value)} required={panel === "button"} />}
        <button type="submit">Insert</button><button type="button" onClick={() => setPanel(null)}>Cancel</button>
      </form>}
      {message && <p className="canvas-hint" role="status">{message}</p>}
      <p className="canvas-hint">{selectedText ? "Formatting selected text" : `Formatting block ${active + 1}`} · Highlight words to format them individually.</p>
      <div className="canvas-blocks">
        {blocks.map((block, index) => {
          const meta = BLOCK_TYPES.find((item) => item.value === block.type) || BLOCK_TYPES[0];
          const doc = readRichText(block.text);
          return <div className={`canvas-block canvas-block-${block.type}${index === active ? " is-current-block" : ""}`} key={index}
            onPointerDownCapture={() => { if (activeIndex.current !== index) { selection.current = null; setSelectedText(false); setSelectionFormat({}); } activate(index); }}
            onFocusCapture={() => activate(index)}>
            <div className="canvas-block-bar">
              <select aria-label={`Block ${index + 1} type`} className="canvas-type-select" onFocus={() => { activate(index); setSelectedText(false); selection.current = null; }} value={block.type}
                onChange={(event) => update(index, { type: event.target.value as BlockType })}>
                {BLOCK_TYPES.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
              <div className="canvas-block-controls">
                <button type="button" className="canvas-icon-btn" aria-label="Move block up" disabled={!index} onClick={() => move(index, -1)}>↑</button>
                <button type="button" className="canvas-icon-btn" aria-label="Move block down" disabled={index === blocks.length - 1} onClick={() => move(index, 1)}>↓</button>
                <button type="button" className="canvas-icon-btn canvas-icon-danger" aria-label="Remove block" onClick={() => remove(index)}>×</button>
              </div>
            </div>
            {doc.media ? <RichMedia media={doc.media} /> : doc.divider ? <hr /> :
              <RichBlockEditor value={block.text} index={index} placeholder={meta.placeholder} fontFamily="inherit"
                onFocus={(index) => {
                  const editor = root.current?.querySelector<HTMLElement>(`[data-rich-editor="${index}"]`);
                  if (editor && activeEditor.current !== editor) { activeEditor.current = editor; selection.current = null; setSelectedText(false); setSelectionFormat({}); }
                  activate(index);
                }} onChange={(text) => update(index, { text })} />}
          </div>;
        })}
      </div>
      <button type="button" className="composer-tool-button" onClick={() => addBlock("paragraph")}>+ Add paragraph</button>
    </div>
  );
}
