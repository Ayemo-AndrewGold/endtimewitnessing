import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/api";
import { fetchPublicTracts } from "@/lib/tracts";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/writings`, changeFrequency: "weekly", priority: 0.9 },
  ];

  try {
    const tracts = await fetchPublicTracts();
    const writingPages = tracts.map((tract) => {
      const dateValue = tract.updated_at || tract.date;
      const date = dateValue ? new Date(dateValue) : undefined;
      return {
        url: `${SITE_URL}/tracts/${encodeURIComponent(tract.slug)}`,
        ...(date && !Number.isNaN(date.getTime()) ? { lastModified: date } : {}),
        changeFrequency: "monthly" as const,
        priority: 0.7,
      };
    });
    return [...pages, ...writingPages];
  } catch {
    return pages;
  }
}
