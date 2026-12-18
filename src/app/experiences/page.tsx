import { Suspense } from "react";
import type { Metadata } from "next";
import type { Activity } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import {
  CATEGORY_LIST,
  getCategoryMeta,
  getGamesByCategory,
  getPrimaryCategorySlugForItem,
  getUnifiedCatalog,
  type CategorySlug,
} from "@/lib/categoryCatalog";
import { buildPageMetadata, canonicalUrl, SITE_NAME } from "@/lib/seo";
import {
  ExperiencesClient,
  type ExperienceItem,
} from "@/components/experiences/ExperiencesClient";
import { ActivityCardSkeleton } from "@/components/activities/ActivityCard";

export const revalidate = 60;

export const metadata: Metadata = buildPageMetadata({
  title: "All Browser Games & Experiences — Play Free Online | Bored?",
  description:
    "Browse the complete Bored? library of free online browser games—puzzles, arcade reflex challenges, word games, trivia quizzes, strategy boards, and multiplayer duels.",
  path: "/experiences",
  image: "/images/thumbs/dots-and-boxes.webp",
});

export default async function ExperiencesPage() {
  const baseCatalog = getUnifiedCatalog();
  const dbBySlug = new Map<string, Activity>();

  try {
    const rows = await prisma.activity.findMany({
      where: { active: true },
    });
    for (const row of rows) {
      dbBySlug.set(row.slug, row);
    }
  } catch {
    // Use static registry fallback cleanly
  }

  // Precompute category memberships from canonical registry helper
  const categorySlugSets = new Map<CategorySlug, Set<string>>();
  for (const cat of CATEGORY_LIST) {
    categorySlugSets.set(
      cat.slug,
      new Set(getGamesByCategory(cat.slug).map((g) => g.slug))
    );
  }

  const games: ExperienceItem[] = baseCatalog.map((item) => {
    const db = dbBySlug.get(item.slug);
    const primaryCategory = getPrimaryCategorySlugForItem(item.slug, item.category);
    const meta = getCategoryMeta(primaryCategory);
    const categoriesMatched = CATEGORY_LIST.filter((cat) =>
      categorySlugSets.get(cat.slug)?.has(item.slug)
    ).map((cat) => cat.slug);

    return {
      ...item,
      id: db?.id ?? item.id,
      playCount: db?.playCount ?? item.playCount,
      rating: db?.rating ?? item.rating,
      difficulty: db?.difficulty || item.difficulty,
      estimatedTime: db?.estimatedTime || item.estimatedTime,
      points: db?.points ?? item.points,
      primaryCategory,
      categoryLabel: meta?.name.replace(/ & .*| Games/g, "") ?? "Arcade",
      categoriesMatched,
    };
  });

  const categoryOptions = [
    { slug: "all" as const, label: "All Games", count: games.length },
    ...CATEGORY_LIST.map((cat) => ({
      slug: cat.slug,
      label: cat.name.replace(" Games", ""),
      count: games.filter((g) => g.categoriesMatched.includes(cat.slug)).length,
    })),
  ];

  const pageUrl = canonicalUrl("/experiences");
  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "All Browser Games & Experiences",
    description: metadata.description,
    url: pageUrl,
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: canonicalUrl("/"),
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: games.length,
      itemListElement: games.slice(0, 30).map((game, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: game.title,
        url: canonicalUrl(game.playUrl),
      })),
    },
  };

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: canonicalUrl("/") },
      { "@type": "ListItem", position: 2, name: "Experiences", item: pageUrl },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <Suspense
        fallback={
          <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-2 lg:grid-cols-4 gap-5">
            {Array.from({ length: 8 }).map((_, i) => (
              <ActivityCardSkeleton key={i} />
            ))}
          </div>
        }
      >
        <ExperiencesClient games={games} categoryOptions={categoryOptions} />
      </Suspense>
    </>
  );
}
