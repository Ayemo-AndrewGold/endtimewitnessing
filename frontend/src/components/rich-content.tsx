import { resolveMediaUrl } from "@/lib/api";
import { MediaImage } from "@/components/media-image";
import { fontStack, safeColor, safeFont, safeSize, safeUrl, type RichDocument, type RichRun } from "@/lib/rich-text";

export function RichInline({ runs }: { runs: RichRun[] }) {
  return runs.map((run, index) => {
    let content: React.ReactNode = run.text;
    if (run.bold) content = <strong>{content}</strong>;
    if (run.italic) content = <em>{content}</em>;
    if (run.strike) content = <s>{content}</s>;
    if (run.underline) content = <u>{content}</u>;
    if (run.code) content = <code>{content}</code>;
    if (run.sup) content = <sup>{content}</sup>;
    if (run.sub) content = <sub>{content}</sub>;
    const color = safeColor(run.color || "");
    const backgroundColor = safeColor(run.highlight || "");
    const fontSize = safeSize(run.size);
    const fontFamily = fontStack(safeFont(run.font));
    if (color || backgroundColor || fontSize || fontFamily) content = <span style={{ color, backgroundColor, fontSize, fontFamily }}>{content}</span>;
    const href = safeUrl(run.href || "");
    if (href) content = <a href={href}>{content}</a>;
    return <span key={index} style={{ whiteSpace: "pre-wrap" }}>{content}</span>;
  });
}

export function RichMedia({ media }: { media: NonNullable<RichDocument["media"]> }) {
  const url = safeUrl(media.url, true);
  if (!url) return null;
  const src = resolveMediaUrl(url) || url;
  if (media.kind === "image") {
    return <figure className="article-embedded-media"><MediaImage src={src} alt={media.label || "Article image"} sizes="(max-width: 680px) 100vw, 800px" hideOnError />{media.label && <figcaption>{media.label}</figcaption>}</figure>;
  }
  if (media.kind === "audio") return <figure className="article-embedded-media"><audio controls src={src} />{media.label && <figcaption>{media.label}</figcaption>}</figure>;
  if (media.kind === "video") return <figure className="article-embedded-media"><video controls src={src} />{media.label && <figcaption>{media.label}</figcaption>}</figure>;
  return null;
}
