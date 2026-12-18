import type { Metadata } from "next";
import type { Activity } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { MainMenu } from "@/components/home/MainMenu";
import {
  getCategoryMeta,
  getPrimaryCategorySlugForItem,
  getUnifiedCatalog,
  type CatalogItem,
} from "@/lib/categoryCatalog";
import { buildPageMetadata, canonicalUrl, HOME_FAQS, SITE_NAME } from "@/lib/seo";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "Bored? Play Free Online Browser Games & Multiplayer Duels",
  description:
    "Discover free online games you can play right in your browser—solve puzzles, test your reflexes, explore quizzes, and challenge friends with instant 4-digit room codes.",
  path: "/",
});

export interface HomeCatalogItem extends CatalogItem {
  categoryLabel: string;
}

const DEFAULT_RECENT_ADDITION_SLUGS = [
  "exact-match",
  "alien-escape",
  "basketball-flick",
  "guess-the-location",
];

export default async function HomePage() {
  const baseCatalog = getUnifiedCatalog();
  const dbBySlug = new Map<string, Activity>();
  let dbConnected = false;

  try {
    const rows = await prisma.activity.findMany({
      where: { active: true },
      orderBy: { playCount: "desc" },
    });
    dbConnected = true;
    for (const row of rows) {
      dbBySlug.set(row.slug, row);
    }
  } catch {
    dbConnected = false;
  }

  const mergedCatalog: HomeCatalogItem[] = baseCatalog.map((item) => {
    const db = dbBySlug.get(item.slug);
    const primaryCat = getPrimaryCategorySlugForItem(item.slug, item.category);
    const catMeta = getCategoryMeta(primaryCat);
    const categoryLabel = catMeta?.name.replace(/ & .*| Games/g, "") ?? "Arcade";

    if (!db) {
      return { ...item, categoryLabel };
    }
    return {
      ...item,
      id: db.id,
      playCount: db.playCount ?? item.playCount,
      rating: db.rating ?? item.rating,
      difficulty: db.difficulty || item.difficulty,
      estimatedTime: db.estimatedTime || item.estimatedTime,
      points: db.points ?? item.points,
      categoryLabel,
    };
  });

  // Use real newer DB entries when available, otherwise surface newest verified arcade additions
  let recentSlugs: string[] = DEFAULT_RECENT_ADDITION_SLUGS;
  if (dbConnected && dbBySlug.size > 0) {
    const rows = Array.from(dbBySlug.values()).filter(
      (r) => r.createdAt && r.createdAt.getTime() > 0
    );
    const uniqueDates = new Set(rows.map((r) => Math.floor(r.createdAt.getTime() / 60000)));
    if (uniqueDates.size > 1) {
      const oldestMs = Math.min(...rows.map((r) => r.createdAt.getTime()));
      const newer = rows
        .filter((r) => r.createdAt.getTime() - oldestMs > 1000 * 60 * 60)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, 4)
        .map((r) => r.slug);
      if (newer.length > 0) {
        recentSlugs = newer;
      }
    }
  }

  const websiteJsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE_NAME,
    url: canonicalUrl("/"),
    description:
      "Play free browser games, logic puzzles, trivia quizzes, and real-time multiplayer room duels on Bored?.",
    potentialAction: {
      "@type": "SearchAction",
      target: `${canonicalUrl("/experiences")}?search={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: HOME_FAQS.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: faq.answer,
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <MainMenu activities={mergedCatalog} recentSlugs={recentSlugs} />
    </>
  );
}
