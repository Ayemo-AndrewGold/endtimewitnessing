import Link from "next/link";
import { getHomeTracts } from "@/lib/home-tracts";

export async function FeaturedReflectionLink() {
  const tracts = await getHomeTracts();
  const reflection = tracts?.find((tract) =>
    !tract.tags.some((tag) => /scripture|bible|biblical/i.test(tag)),
  );
  return <Link className="welcome-featured-action" href={reflection ? `/tracts/${reflection.slug}` : "/writings"}>
    Read the featured reflection
  </Link>;
}
