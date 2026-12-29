"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { plainRichText } from "@/lib/rich-text";
import type { TractBlock } from "@/lib/tracts";
import styles from "./writing-canvas.module.css";

type StyleId = "paragraph" | "heading" | "quote" | "list-item";

const DOCK_TOOLS: {
  id: StyleId;
  label: string;
  hint: string;
}[] = [
  { id: "paragraph", label: "Body text", hint: "Normal paragraph" },
  { id: "heading", label: "Heading", hint: "Section checkpoint" },
  { id: "quote", label: "Quote", hint: "Scripture or callout" },
  { id: "list-item", label: "List", hint: "Bullet points" },
];

function ToolIcon({ id }: { id: StyleId | "undo" }) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      height="18"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
      viewBox="0 0 24 24"
      width="18"
    >
      {id === "paragraph" ? (
        <>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h10" />
        </>
      ) : id === "heading" ? (
        <>
          <path d="M6 12h12" />
          <path d="M6 5v14" />
          <path d="M18 5v14" />
        </>
      ) : id === "quote" ? (
        <>
          <path d="M10 11H6a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v7a4 4 0 0 1-4 4" />
          <path d="M19 11h-4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v7a4 4 0 0 1-4 4" />
        </>
      ) : id === "list-item" ? (
        <>
          <path d="M9 6h11" />
          <path d="M9 12h11" />
          <path d="M9 18h11" />
          <circle cx="4.5" cy="6" fill="currentColor" r="1" stroke="none" />
          <circle cx="4.5" cy="12" fill="currentColor" r="1" stroke="none" />
          <circle cx="4.5" cy="18" fill="currentColor" r="1" stroke="none" />
        </>
      ) : (
        <>
          <path d="M9 14 4 9l5-5" />
          <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
        </>
      )}
    </svg>
  );
}

/** Convert flat TractBlock[] into a TipTap JSON document, stripping legacy rich envelopes. */
export function blocksToTiptap(blocks: TractBlock[]): JSONContent {
  const content: JSONContent[] = [];
  let listBuffer: JSONContent[] = [];

  const flushList = () => {
    if (listBuffer.length === 0) return;
    content.push({ type: "bulletList", content: listBuffer });
    listBuffer = [];
  };

  for (const block of blocks) {
    const text = plainRichText(block.text ?? "");
    const textNode: JSONContent[] = text ? [{ type: "text", text }] : [];

    if (block.type === "list-item") {
      listBuffer.push({
        type: "listItem",
        content: [{ type: "paragraph", content: textNode }],
      });
      continue;
    }

    flushList();

    if (block.type === "heading") {
      content.push({
        type: "heading",
        attrs: { level: 2 },
        content: textNode,
      });
    } else if (block.type === "quote") {
      content.push({
        type: "blockquote",
        content: [{ type: "paragraph", content: textNode }],
      });
    } else {
      content.push({
        type: "paragraph",
        content: textNode,
      });
    }
  }

  flushList();

  if (content.length === 0) {
    content.push({ type: "paragraph" });
  }

  return { type: "doc", content };
}

function extractText(node?: JSONContent): string {
  if (!node) return "";
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return " ";
  if (!node.content?.length) return "";
  return node.content.map(extractText).join("");
}

/** Convert TipTap JSON back into EndtimeWitness's flat TractBlock[]. */
export function tiptapToBlocks(doc: JSONContent): TractBlock[] {
  const blocks: TractBlock[] = [];

  for (const node of doc.content ?? []) {
    if (node.type === "heading") {
      const text = extractText(node).trim();
      if (text) blocks.push({ type: "heading", text });
    } else if (node.type === "blockquote") {
      const children = node.content ?? [];
      if (children.length === 0) continue;
      for (const child of children) {
        const text = extractText(child).trim();
        if (text) blocks.push({ type: "quote", text });
      }
    } else if (node.type === "bulletList") {
      for (const item of node.content ?? []) {
        const text = (item.content ?? []).map(extractText).join(" ").trim();
        if (text) blocks.push({ type: "list-item", text });
      }
    } else {
      const text = extractText(node).trim();
      if (text) blocks.push({ type: "paragraph", text });
    }
  }

  return blocks.length > 0 ? blocks : [{ type: "paragraph", text: "" }];
}

interface DockPosition {
  x: number;
  y: number;
  placement: "above" | "below";
}

export function WritingCanvas({
  docKey,
  initialBlocks,
  disabled = false,
  onChange,
}: {
  docKey: string;
  initialBlocks: TractBlock[];
  disabled?: boolean;
  onChange: (blocks: TractBlock[]) => void;
}) {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const [dockPos, setDockPos] = useState<DockPosition | null>(null);
  const [activeStyle, setActiveStyle] = useState<StyleId>("paragraph");
  const [canUndo, setCanUndo] = useState(false);
  const [hoveredTool, setHoveredTool] = useState<string | null>(null);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2] },
        bold: false,
        italic: false,
        strike: false,
        code: false,
        codeBlock: false,
        orderedList: false,
        horizontalRule: false,
        hardBreak: false,
        link: false,
        underline: false,
      }),
      Placeholder.configure({
        placeholder:
          "Start writing, or paste your writeup here… Highlight any text to style it as a Heading, Quote, or List.",
      }),
    ],
    content: blocksToTiptap(initialBlocks),
    onUpdate({ editor: ed }) {
      onChangeRef.current(tiptapToBlocks(ed.getJSON()));
    },
  });

  useEffect(() => {
    if (!editor) return;
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  const loadedKeyRef = useRef(docKey);
  useEffect(() => {
    if (!editor) return;
    if (loadedKeyRef.current === docKey) return;
    loadedKeyRef.current = docKey;
    editor.commands.setContent(blocksToTiptap(initialBlocks), {
      emitUpdate: false,
    });
    setDockPos(null);
  }, [docKey, editor, initialBlocks]);

  const computeDock = useCallback(() => {
    if (!editor || !wrapperRef.current || disabled) {
      setDockPos(null);
      return;
    }

    const { from, to, empty } = editor.state.selection;
    if (empty || from === to) {
      setDockPos(null);
      setHoveredTool(null);
      return;
    }

    if (editor.isActive("heading", { level: 2 })) {
      setActiveStyle("heading");
    } else if (editor.isActive("blockquote")) {
      setActiveStyle("quote");
    } else if (editor.isActive("bulletList")) {
      setActiveStyle("list-item");
    } else {
      setActiveStyle("paragraph");
    }
    setCanUndo(editor.can().undo());

    try {
      const wrapperRect = wrapperRef.current.getBoundingClientRect();
      const start = editor.view.coordsAtPos(from);
      const end = editor.view.coordsAtPos(to);

      const left = Math.min(start.left, end.left);
      const right = Math.max(start.right, end.right);
      const top = Math.min(start.top, end.top);
      const bottom = Math.max(start.bottom, end.bottom);

      const centerX = (left + right) / 2 - wrapperRect.left;
      const halfDock = 112;
      const clampedX = Math.max(
        halfDock,
        Math.min(wrapperRect.width - halfDock, centerX),
      );

      const placement: "above" | "below" = top < 130 ? "below" : "above";
      const y =
        placement === "above"
          ? top - wrapperRect.top - 12
          : bottom - wrapperRect.top + 12;

      setDockPos({ x: clampedX, y, placement });
    } catch {
      setDockPos(null);
    }
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) return;

    const handleSelection = () => computeDock();
    const handleBlur = () => {
      setDockPos(null);
      setHoveredTool(null);
    };

    editor.on("selectionUpdate", handleSelection);
    editor.on("transaction", handleSelection);
    editor.on("blur", handleBlur);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDockPos(null);
        setHoveredTool(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", handleSelection);

    return () => {
      editor.off("selectionUpdate", handleSelection);
      editor.off("transaction", handleSelection);
      editor.off("blur", handleBlur);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", handleSelection);
    };
  }, [editor, computeDock]);

  function applyStyle(style: StyleId) {
    if (!editor) return;

    if (style !== "paragraph") {
      const { from, to, $from, $to } = editor.state.selection;
      if (
        $from.sameParent($to) &&
        $from.parent.type.name === "paragraph" &&
        !editor.isActive("blockquote") &&
        !editor.isActive("bulletList")
      ) {
        const parentStart = $from.start();
        const fullText = $from.parent.textContent;
        const startOffset = Math.max(0, from - parentStart);
        const endOffset = Math.min(fullText.length, to - parentStart);
        const before = fullText.slice(0, startOffset).trimEnd();
        const selected = fullText.slice(startOffset, endOffset).trim();
        const after = fullText.slice(endOffset).trimStart();

        if (selected && (before.length > 0 || after.length > 0)) {
          const nodes: JSONContent[] = [];
          if (before) {
            nodes.push({
              type: "paragraph",
              content: [{ type: "text", text: before }],
            });
          }
          if (style === "heading") {
            nodes.push({
              type: "heading",
              attrs: { level: 2 },
              content: [{ type: "text", text: selected }],
            });
          } else if (style === "quote") {
            nodes.push({
              type: "blockquote",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: selected }],
                },
              ],
            });
          } else if (style === "list-item") {
            nodes.push({
              type: "bulletList",
              content: [
                {
                  type: "listItem",
                  content: [
                    {
                      type: "paragraph",
                      content: [{ type: "text", text: selected }],
                    },
                  ],
                },
              ],
            });
          }
          if (after) {
            nodes.push({
              type: "paragraph",
              content: [{ type: "text", text: after }],
            });
          }

          editor
            .chain()
            .focus()
            .insertContentAt({ from: $from.before(), to: $from.after() }, nodes)
            .run();
          setDockPos(null);
          return;
        }
      }
    }

    const chain = editor.chain().focus();

    if (style === "paragraph") {
      if (editor.isActive("bulletList")) {
        chain.toggleBulletList().run();
      } else if (editor.isActive("blockquote")) {
        chain.toggleBlockquote().run();
      } else {
        chain.setParagraph().run();
      }
    } else if (style === "heading") {
      if (editor.isActive("bulletList")) chain.toggleBulletList();
      if (editor.isActive("blockquote")) chain.toggleBlockquote();
      chain.toggleHeading({ level: 2 }).run();
    } else if (style === "quote") {
      if (editor.isActive("bulletList")) chain.toggleBulletList();
      if (editor.isActive("heading")) chain.setParagraph();
      chain.toggleBlockquote().run();
    } else if (style === "list-item") {
      if (editor.isActive("blockquote")) chain.toggleBlockquote();
      if (editor.isActive("heading")) chain.setParagraph();
      chain.toggleBulletList().run();
    }

    requestAnimationFrame(() => computeDock());
  }

  return (
    <div className="admin-field">
      <span className="admin-label">Body</span>
      <div
        className={`${styles.wrapper} ${styles.surface} ${styles.editor}`}
        ref={wrapperRef}
      >
        <EditorContent editor={editor} />

        {dockPos && !disabled && (
          <div
            className={`${styles.dock}${dockPos.placement === "above" ? ` ${styles.dockAbove}` : ""}`}
            onMouseDown={(e) => e.preventDefault()}
            style={{ left: dockPos.x, top: dockPos.y }}
          >
            <div
              aria-label="Text formatting"
              className={styles.toolbar}
              role="toolbar"
            >
              {DOCK_TOOLS.map((tool) => {
                const selected = activeStyle === tool.id;
                const showTip = hoveredTool === tool.id;
                return (
                  <div className={styles.toolWrap} key={tool.id}>
                    <button
                      aria-label={tool.label}
                      aria-pressed={selected}
                      className={`${styles.toolBtn}${selected ? ` ${styles.isSelected}` : ""}`}
                      onBlur={() => setHoveredTool(null)}
                      onClick={() => applyStyle(tool.id)}
                      onFocus={() => setHoveredTool(tool.id)}
                      onMouseEnter={() => setHoveredTool(tool.id)}
                      onMouseLeave={() => setHoveredTool(null)}
                      type="button"
                    >
                      <ToolIcon id={tool.id} />
                    </button>
                    {showTip && (
                      <div
                        className={`${styles.tooltip} ${
                          dockPos.placement === "above"
                            ? styles.tooltipAbove
                            : styles.tooltipBelow
                        }`}
                      >
                        {tool.label}
                        <span className={styles.tooltipHint}>· {tool.hint}</span>
                      </div>
                    )}
                  </div>
                );
              })}

              <div aria-hidden="true" className={styles.divider} />

              <div className={styles.toolWrap}>
                <button
                  aria-label="Undo"
                  className={styles.toolBtn}
                  disabled={!canUndo}
                  onBlur={() => setHoveredTool(null)}
                  onClick={() => {
                    editor?.chain().focus().undo().run();
                    requestAnimationFrame(() => computeDock());
                  }}
                  onFocus={() => setHoveredTool("undo")}
                  onMouseEnter={() => setHoveredTool("undo")}
                  onMouseLeave={() => setHoveredTool(null)}
                  type="button"
                >
                  <ToolIcon id="undo" />
                </button>
                {hoveredTool === "undo" && canUndo && (
                  <div
                    className={`${styles.tooltip} ${
                      dockPos.placement === "above"
                        ? styles.tooltipAbove
                        : styles.tooltipBelow
                    }`}
                  >
                    Undo
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
      <p className={styles.hint}>
        Highlight any text to style it as a Heading, Quote, or List.
      </p>
    </div>
  );
}
