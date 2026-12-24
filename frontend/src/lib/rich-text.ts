const PREFIX = "[[ETW-RICH-1]]";

export type RichRun = {
  text: string;
  size?: number;
  font?: WritingFont;
  bold?: boolean;
  italic?: boolean;
  strike?: boolean;
  underline?: boolean;
  code?: boolean;
  sup?: boolean;
  sub?: boolean;
  color?: string;
  highlight?: string;
  href?: string;
};
export type RichDocument = {
  runs: RichRun[];
  font?: WritingFont;
  size?: number;
  align?: "left" | "center" | "right" | "justify";
  numbered?: boolean;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  quoteStyle?: "block" | "pull" | "callout";
  divider?: boolean;
  button?: boolean;
  media?: { kind: "image" | "audio" | "video"; url: string; label: string };
};

export const WRITING_FONTS = ["Newsreader", "Spectral", "Source Serif 4", "Libre Baskerville", "Georgia"] as const;
export type WritingFont = typeof WRITING_FONTS[number];
export const FONT_SIZES = [14, 16, 18, 20, 24, 28, 32, 36] as const;
export function safeFont(value: unknown): WritingFont | undefined {
  return WRITING_FONTS.find((font) => font === value);
}
export function safeSize(value: unknown): number | undefined {
  return typeof value === "number" && (FONT_SIZES as readonly number[]).includes(value) ? value : undefined;
}
export function fontStack(font?: WritingFont): string | undefined {
  return font ? `"${font}", Georgia, serif` : undefined;
}

export function safeUrl(value: string, media = false): string | undefined {
  const url = value.trim();
  if (media && /^\/uploads\/[a-zA-Z0-9_./-]+$/.test(url) && !url.includes("..")) return url;
  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" || parsed.protocol === "http:" || (!media && parsed.protocol === "mailto:")) return url;
  } catch { /* Invalid URL */ }
}

export function safeColor(value: string): string | undefined {
  if (/^#[\da-f]{6}$/i.test(value)) return value;
  const match = /^rgb\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})\s*\)$/i.exec(value);
  if (match && match.slice(1).every((part) => Number(part) <= 255)) {
    return "#" + match.slice(1).map((part) => Number(part).toString(16).padStart(2, "0")).join("");
  }
}

export function readRichText(text: string): RichDocument {
  if (text.startsWith(PREFIX)) {
    try {
      const doc = JSON.parse(text.slice(PREFIX.length));
      if (doc && Array.isArray(doc.runs) && doc.runs.every((run: RichRun) => run && typeof run.text === "string")) {
        const runs: RichRun[] = doc.runs.map((run: RichRun) => ({
          text: run.text,
          size: safeSize(run.size),
          font: safeFont(run.font),
          bold: run.bold === true || undefined, italic: run.italic === true || undefined,
          strike: run.strike === true || undefined, underline: run.underline === true || undefined,
          code: run.code === true || undefined, sup: run.sup === true || undefined, sub: run.sub === true || undefined,
          color: typeof run.color === "string" ? safeColor(run.color) : undefined,
          highlight: typeof run.highlight === "string" ? safeColor(run.highlight) : undefined,
          href: typeof run.href === "string" ? safeUrl(run.href) : undefined,
        }));
        const cleaned: RichDocument = { runs };
        const font = safeFont(doc.font);
        if (font) cleaned.font = font;
        const size = safeSize(doc.size);
        if (size) cleaned.size = size;
        if (["left", "center", "right", "justify"].includes(doc.align)) cleaned.align = doc.align;
        if (doc.numbered === true) cleaned.numbered = true;
        if ([1, 2, 3, 4, 5, 6].includes(doc.headingLevel)) cleaned.headingLevel = doc.headingLevel;
        if (["block", "pull", "callout"].includes(doc.quoteStyle)) cleaned.quoteStyle = doc.quoteStyle;
        if (doc.divider === true) cleaned.divider = true;
        if (doc.button === true) cleaned.button = true;
        if (doc.media && ["image", "audio", "video"].includes(doc.media.kind) && typeof doc.media.url === "string" && safeUrl(doc.media.url, true)) {
          cleaned.media = { kind: doc.media.kind, url: doc.media.url, label: typeof doc.media.label === "string" ? doc.media.label : "" };
        }
        return cleaned;
      }
    } catch { /* Treat unrecognized content as plain text */ }
  }
  return { runs: [{ text }] };
}

export function writeRichText(doc: RichDocument): string {
  doc = JSON.parse(JSON.stringify(doc)) as RichDocument;
  const run = doc.runs[0];
  if (doc.runs.length === 1 && run && Object.keys(run).length === 1 && Object.keys(doc).length === 1 && !run.text.startsWith(PREFIX)) {
    return run.text;
  }
  if (!doc.runs.length && !doc.media && !doc.divider) return "";
  return PREFIX + JSON.stringify(doc);
}

export function plainRichText(text: string): string {
  const doc = readRichText(text);
  return doc.media ? doc.media.label : doc.runs.map((run) => run.text).join("");
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/\n/g, "<br>");
}

export function richEditorHtml(doc: RichDocument): string {
  return doc.runs.map((run) => {
    let html = escapeHtml(run.text);
    for (const [enabled, tag] of [[run.bold, "strong"], [run.italic, "em"], [run.strike, "s"], [run.underline, "u"], [run.code, "code"], [run.sup, "sup"], [run.sub, "sub"]] as const) {
      if (enabled) html = `<${tag}>${html}</${tag}>`;
    }
    const styles = [safeColor(run.color || "") && `color:${safeColor(run.color || "")}`, safeColor(run.highlight || "") && `background-color:${safeColor(run.highlight || "")}`].filter(Boolean).join(";");
    const size = safeSize(run.size);
    if (size) html = `<span style="font-size:${size}px">${html}</span>`;
    if (safeFont(run.font)) html = `<span style="font-family:${run.font}">${html}</span>`;
    if (styles) html = `<span style="${styles}">${html}</span>`;
    const href = safeUrl(run.href || "");
    if (href) html = `<a href="${escapeHtml(href)}">${html}</a>`;
    return html;
  }).join("");
}

export function readEditorRuns(root: HTMLElement): RichRun[] {
  const runs: RichRun[] = [];
  function append(text: string, marks: Omit<RichRun, "text">) {
    if (!text) return;
    const previous = runs[runs.length - 1];
    if (previous && JSON.stringify({ ...previous, text: "" }) === JSON.stringify({ ...marks, text: "" })) previous.text += text;
    else runs.push({ ...marks, text });
  }
  function walk(node: Node, inherited: Omit<RichRun, "text">) {
    if (node.nodeType === Node.TEXT_NODE) { append(node.textContent || "", inherited); return; }
    if (!(node instanceof HTMLElement)) return;
    const tag = node.tagName;
    if (tag === "BR" && node.parentElement && ["DIV", "P"].includes(node.parentElement.tagName) && node.parentElement.childNodes.length === 1) return;
    if (tag === "BR") { append("\n", inherited); return; }
    const marks = { ...inherited };
    if (node.style.fontWeight === "normal" || (node.style.fontWeight && Number(node.style.fontWeight) < 600)) delete marks.bold;
    if (node.style.fontStyle === "normal") delete marks.italic;
    if (["B", "STRONG"].includes(tag) || Number(node.style.fontWeight) >= 600 || node.style.fontWeight === "bold") marks.bold = true;
    if (["I", "EM"].includes(tag) || node.style.fontStyle === "italic") marks.italic = true;
    if (["S", "STRIKE", "DEL"].includes(tag) || node.style.textDecorationLine.includes("line-through")) marks.strike = true;
    if (tag === "U" || node.style.textDecorationLine.includes("underline")) marks.underline = true;
    if (tag === "CODE") marks.code = true;
    if (tag === "SUP") marks.sup = true;
    if (tag === "SUB") marks.sub = true;
    const color = safeColor(node.style.color || (tag === "FONT" ? node.getAttribute("color") || "" : ""));
    const highlight = safeColor(node.style.backgroundColor);
    const href = tag === "A" ? safeUrl(node.getAttribute("href") || "") : undefined;
    const size = safeSize(Number.parseInt(node.style.fontSize, 10));
    if (size) marks.size = size;
    else if (node.style.fontSize === "inherit") delete marks.size;
    const font = safeFont(node.style.fontFamily.replace(/["']/g, "").split(",")[0].trim());
    if (font) marks.font = font;
    else if (node.style.fontFamily === "inherit") delete marks.font;
    if (color) marks.color = color;
    if (highlight) marks.highlight = highlight;
    if (href) marks.href = href;
    if (["DIV", "P"].includes(tag) && node.previousSibling && runs.length && !runs[runs.length - 1].text.endsWith("\n")) append("\n", inherited);
    node.childNodes.forEach((child) => walk(child, marks));
  }
  root.childNodes.forEach((node) => walk(node, {}));
  return runs;
}
