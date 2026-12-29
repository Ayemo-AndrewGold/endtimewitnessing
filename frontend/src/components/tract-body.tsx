import type { TractBlock } from "@/lib/tracts";
import { fontStack, readRichText } from "@/lib/rich-text";
import { RichInline, RichMedia } from "@/components/rich-content";

export function TractBody({
  blocks,
  closingNote,
}: {
  blocks: TractBlock[];
  closingNote?: string | null;
}) {
  const elements: React.ReactNode[] = [];
  let firstParagraphRendered = false;

  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    if (!block?.text?.trim()) continue;
    const doc = readRichText(block.text);
    const fontFamily = fontStack(doc.font);
    const fontSize = doc.size;
    const align = ["left", "center", "right", "justify"].includes(doc.align || "") ? doc.align : undefined;
    if (doc.media) {
      elements.push(<RichMedia key={`media-${i}`} media={doc.media} />);
      continue;
    }
    if (doc.divider) {
      elements.push(<hr key={`divider-${i}`} />);
      continue;
    }

    if (block.type === "list-item") {
      const items: ReturnType<typeof readRichText>[] = [];
      const numbered = !!doc.numbered;
      while (i < blocks.length && blocks[i].type === "list-item" && !!readRichText(blocks[i].text).numbered === numbered) {
        if (blocks[i].text.trim()) items.push(readRichText(blocks[i].text));
        i += 1;
      }
      i -= 1;
      const List = numbered ? "ol" : "ul";
      elements.push(
        <List className="article-list" key={`list-${i}`}>
          {items.map((item, idx) => (
            <li key={`${i}-${idx}`} style={{ fontFamily: fontStack(item.font), textAlign: item.align, fontSize: item.size }}><RichInline runs={item.runs} /></li>
          ))}
        </List>,
      );
      continue;
    }

    if (block.type === "heading") {
      const rawLevel = doc.headingLevel && [1, 2, 3, 4, 5, 6].includes(doc.headingLevel) ? doc.headingLevel : 2;
      const level = rawLevel === 1 ? 2 : rawLevel;
      const Heading = `h${level}` as "h2" | "h3" | "h4" | "h5" | "h6";
      elements.push(
        <Heading
          className="writing-section-heading"
          id={`section-${i}`}
          key={`h-${i}`}
          style={{ textAlign: align, fontFamily, fontSize }}
        >
          <RichInline runs={doc.runs} />
        </Heading>,
      );
      continue;
    }

    if (block.type === "quote") {
      elements.push(
        <blockquote
          className={doc.quoteStyle === "pull" ? "article-pull-quote" : doc.quoteStyle === "callout" ? "article-callout" : undefined}
          key={`q-${i}`}
          style={{ textAlign: align, fontFamily, fontSize }}
        >
          <RichInline runs={doc.runs} />
        </blockquote>,
      );
      continue;
    }

    const isOpening = !firstParagraphRendered;
    firstParagraphRendered = true;
    elements.push(
      <p
        className={doc.button ? "article-link-button" : isOpening ? "article-opening" : undefined}
        key={`p-${i}`}
        style={{ textAlign: align, fontFamily, fontSize }}
      >
        <RichInline runs={doc.runs} />
      </p>,
    );
  }

  return (
    <div className="article-body writing-body" id="writing-body">
      {elements}
      {closingNote?.trim() && (
        <footer className="article-closing">
          <span aria-hidden="true" />
          <p>{closingNote.trim()}</p>
        </footer>
      )}
    </div>
  );
}
