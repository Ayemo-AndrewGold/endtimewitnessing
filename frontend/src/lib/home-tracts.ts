import { cache } from "react";
import { fetchPublicTracts } from "@/lib/tracts";

// Share one request between the featured link and the home reading library.
export const getHomeTracts = cache(async () => {
  try {
    return await fetchPublicTracts(undefined, AbortSignal.timeout(3000));
  } catch {
    return null;
  }
});
