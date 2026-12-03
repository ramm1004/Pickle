import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/brand";
import { SCENES } from "@/lib/scenes";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: BRAND.domain, lastModified: new Date(), changeFrequency: "weekly", priority: 1 },
    ...SCENES.filter((s) => ["shop", "stories"].includes(s.id)).map((s) => ({
      url: `${BRAND.domain}/#${s.id}`,
      lastModified: new Date(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
