import Link from "next/link";
import { getHomeTracts } from "@/lib/home-tracts";
import { resolveWritingType } from "@/lib/tracts";

export async function FeaturedReflectionLink() {
  const tracts = await getHomeTracts();
  const reflection =
    tracts?.find((tract) => tract.featured) ??
    tracts?.find((tract) => resolveWritingType(tract) === "reflection");

  if (!reflection) return null;

  const label =
    reflection.title.length <= 42
      ? `Read “${reflection.title}”`
      : "Read the featured reflection";

  return (
    <Link
      aria-label={`Read featured reflection: ${reflection.title}`}
      className="welcome-featured-action"
      href={`/tracts/${reflection.slug}`}
      title={reflection.title}
    >
      {label}
    </Link>
  );
}
