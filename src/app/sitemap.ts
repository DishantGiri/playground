import type { MetadataRoute } from "next";
import { CATEGORY_LIST, getUnifiedCatalog } from "@/lib/categoryCatalog";
import { canonicalUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "daily", priority: 1.0 },
    { path: "/experiences", changeFrequency: "daily", priority: 0.95 },
    { path: "/explore", changeFrequency: "daily", priority: 0.9 },
    { path: "/multiplayer", changeFrequency: "daily", priority: 0.9 },
    { path: "/leaderboard", changeFrequency: "daily", priority: 0.7 },
    { path: "/daily", changeFrequency: "daily", priority: 0.7 },
  ];

  const categoryEntries: MetadataRoute.Sitemap = CATEGORY_LIST.map((cat) => ({
    url: canonicalUrl(`/games/${cat.slug}`),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const seenUrls = new Set<string>(
    [...staticRoutes.map((r) => canonicalUrl(r.path)), ...categoryEntries.map((c) => c.url)]
  );

  const gameEntries: MetadataRoute.Sitemap = [];
  for (const item of getUnifiedCatalog()) {
    // Exclude parameterized redirect URLs (such as /multiplayer?game=...) from sitemap.xml
    if (!item.playUrl.startsWith("/play/") && !item.playUrl.startsWith("/quiz/")) {
      continue;
    }
    const url = canonicalUrl(item.playUrl);
    if (seenUrls.has(url)) continue;
    seenUrls.add(url);
    gameEntries.push({
      url,
      changeFrequency: "weekly",
      priority: 0.75,
    });
  }

  return [
    ...staticRoutes.map((r) => ({
      url: canonicalUrl(r.path),
      changeFrequency: r.changeFrequency,
      priority: r.priority,
    })),
    ...categoryEntries,
    ...gameEntries,
  ];
}
