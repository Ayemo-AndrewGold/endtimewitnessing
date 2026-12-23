"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchPublicTracts } from "@/lib/tracts";

export function FeaturedReflectionLink() {
  const [href, setHref] = useState("/writings");

  useEffect(() => {
    let active = true;
    fetchPublicTracts()
      .then((tracts) => {
        if (!active) return;
        const reflection = tracts.find((tract) =>
          !tract.tags.some((tag) => /scripture|bible|biblical/i.test(tag)),
        );
        if (reflection) setHref(`/tracts/${reflection.slug}`);
      })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  return (
    <Link className="welcome-featured-action" href={href}>
      Read the featured reflection
    </Link>
  );
}
