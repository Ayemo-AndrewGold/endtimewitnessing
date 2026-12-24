import { getHomeTracts } from "@/lib/home-tracts";
import { TractCollection } from "@/components/tract-collection";

export async function HomeTractCollection({ variant = "home" }: { variant?: "home" | "archive" }) {
  const tracts = await getHomeTracts();
  return <TractCollection variant={variant} initialTracts={tracts ?? undefined} />;
}
