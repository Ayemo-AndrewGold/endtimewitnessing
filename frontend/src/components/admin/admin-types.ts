import { plainRichText } from "@/lib/rich-text";
import {
  type TractBlock,
  type TractDetail,
  type WritingType,
  resolveWritingType,
} from "@/lib/tracts";

export type DraftEntry = {
  id?: number;
  title: string;
  slug: string;
  author: string;
  date: string;
  excerpt: string;
  tags: string[];
  blocks: TractBlock[];
  closing_note: string;
  cover_image: string | null;
  cover_image_alt: string;
  status: "draft" | "published";
  writing_type: WritingType;
  featured: boolean;
  views?: number;
};

export type AdminSection = "overview" | "tracts" | "subscribers";
export type FilterTab = "all" | "published" | "draft";

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

export function autoExcerpt(blocks: TractBlock[]): string {
  const source =
    blocks.find((b) => b.type === "paragraph" && b.text.trim())?.text ??
    blocks.find((b) => b.text.trim())?.text ??
    "";
  const clean = plainRichText(source).replace(/\s+/g, " ").trim();
  if (clean.length <= 200) return clean;
  const cut = clean.slice(0, 200).replace(/\s+\S*$/, "");
  return `${cut}…`;
}

export function blankEntry(): DraftEntry {
  return {
    title: "",
    slug: "",
    author: "Pastor Gideon",
    date: todayIso(),
    excerpt: "",
    tags: [],
    blocks: [{ type: "paragraph", text: "" }],
    closing_note: "",
    cover_image: null,
    cover_image_alt: "",
    status: "draft",
    writing_type: "reflection",
    featured: false,
  };
}

export function toDraftEntry(item: TractDetail): DraftEntry {
  return {
    id: item.id,
    title: item.title,
    slug: item.slug,
    author: item.author,
    date: item.date,
    excerpt: item.excerpt,
    tags: [...(item.tags || [])],
    blocks:
      item.blocks && item.blocks.length > 0
        ? item.blocks.map((b) => ({ ...b }))
        : [{ type: "paragraph", text: "" }],
    closing_note: item.closing_note || "",
    cover_image: item.cover_image || null,
    cover_image_alt: item.cover_image_alt || "",
    status: item.status,
    writing_type: resolveWritingType(item),
    featured: item.featured,
    views: item.views,
  };
}
