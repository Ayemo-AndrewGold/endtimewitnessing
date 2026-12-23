import type { MetadataRoute } from "next";
import { fetchPublicTracts } from "@/lib/tracts";

const siteUrl = "https://endtimewitnessing.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = [
    { url: siteUrl, changeFrequency: "weekly", priority: 1 },
    { url: `${siteUrl}/writings`, changeFrequency: "weekly", priority: 0.9 },
  ];

  try {
    const tracts = await fetchPublicTracts();
    const writingPages = tracts.map((tract) => {
      const dateValue = tract.updated_at || tract.date;
      const date = dateValue ? new Date(dateValue) : undefined;
      return {
        url: `${siteUrl}/tracts/${encodeURIComponent(tract.slug)}`,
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
