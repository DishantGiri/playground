import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronRight, Compass, Users } from "lucide-react";
import {
  CATEGORY_LIST,
  getCategoryMeta,
  getGamesByCategory,
  getUnifiedCatalog,
  type CategorySlug,
} from "@/lib/categoryCatalog";
import { buildPageMetadata, canonicalUrl, SITE_NAME } from "@/lib/seo";
import { CategoryGamesBrowser } from "@/components/games/CategoryGamesBrowser";
import { ActivityCard } from "@/components/activities/ActivityCard";

interface CategoryPageProps {
  params: Promise<{ category: string }>;
}

export function generateStaticParams() {
  return CATEGORY_LIST.map((cat) => ({ category: cat.slug }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  const meta = getCategoryMeta(category);
  if (!meta) {
    return buildPageMetadata({
      title: "Category Not Found | Bored?",
      description: "Browse free browser games by category on Bored?.",
      path: "/explore",
      noindex: true,
    });
  }

  const games = getGamesByCategory(meta.slug);
  return buildPageMetadata({
    title: meta.seoTitle,
    description: meta.metaDescription,
    path: `/games/${meta.slug}`,
    image: games[0]?.thumbnail,
  });
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category } = await params;
  const meta = getCategoryMeta(category);
  if (!meta) {
    notFound();
  }

  const games = getGamesByCategory(meta.slug);
  const relatedCats = meta.relatedCategories
    .map((slug) => getCategoryMeta(slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const categorySlugSet = new Set(games.map((g) => g.slug));
  const popularOtherGames = getUnifiedCatalog()
    .filter((item) => !categorySlugSet.has(item.slug))
    .sort((a, b) => b.playCount - a.playCount)
    .slice(0, 4);

  const pageUrl = canonicalUrl(`/games/${meta.slug}`);

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: meta.h1,
    description: meta.metaDescription,
    url: pageUrl,
    isPartOf: {
      "@type": "WebSite",
      name: SITE_NAME,
      url: canonicalUrl("/"),
    },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: games.length,
      itemListElement: games.slice(0, 24).map((game, index) => ({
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
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: canonicalUrl("/"),
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Explore Games",
        item: canonicalUrl("/explore"),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: meta.name,
        item: pageUrl,
      },
    ],
  };

  return (
    <div className="min-h-[calc(100dvh-4rem)] w-full bg-[#0B0D12] text-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-10">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#A1A1AA]">
          <Link href="/" className="hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#52525B]" aria-hidden="true" />
          <Link href="/explore" className="hover:text-white transition-colors">
            Explore
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#52525B]" aria-hidden="true" />
          <span className="text-white font-medium">{meta.name}</span>
        </nav>

        {/* Header */}
        <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-3 max-w-3xl">
            <div className="flex items-center gap-3">
              <span className="h-8 w-1.5 rounded-full bg-[#BEF43E]" aria-hidden="true" />
              <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white">
                {meta.h1}
              </h1>
            </div>
            <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
              {meta.intro}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              href="/explore"
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#2B303B] bg-[#171A22] px-4 text-sm font-semibold text-white hover:bg-[#1D212B] transition-colors"
            >
              <Compass className="h-4 w-4 text-[#BEF43E]" aria-hidden="true" />
              Browse All Games
            </Link>
            <Link
              href="/multiplayer"
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#BEF43E] px-4 text-sm font-bold text-[#090B10] hover:bg-[#CCFF52] transition-colors"
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              Multiplayer Arena
            </Link>
          </div>
        </header>

        {/* Crawlable Category Navigation Pills */}
        <nav aria-label="Game categories" className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORY_LIST.map((cat) => {
            const active = cat.slug === (meta.slug as CategorySlug);
            return (
              <Link
                key={cat.slug}
                href={`/games/${cat.slug}`}
                className={`shrink-0 h-10 px-4 rounded-xl inline-flex items-center text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[#BEF43E] text-[#090B10]"
                    : "bg-[#171A22] text-[#A1A1AA] border border-[#2B303B] hover:text-white hover:border-[#3F4656]"
                }`}
              >
                {cat.name}
              </Link>
            );
          })}
        </nav>

        {/* Playable Games Grid */}
        <section aria-labelledby="category-grid-heading">
          <div className="flex items-center justify-between mb-4">
            <h2 id="category-grid-heading" className="text-lg font-bold text-white">
              {meta.name} ({games.length})
            </h2>
          </div>
          <CategoryGamesBrowser items={games} categoryName={meta.name} />
        </section>

        {/* Category Editorial Context */}
        <section
          aria-labelledby="about-category-heading"
          className="rounded-2xl border border-[#2B303B] bg-[#171A22] p-6 sm:p-8 space-y-4"
        >
          <h2 id="about-category-heading" className="font-heading text-xl sm:text-2xl font-bold text-white">
            What is in {meta.name}?
          </h2>
          <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-4xl">
            {meta.explanation}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            {games.slice(0, 8).map((game) => (
              <Link
                key={game.slug}
                href={game.playUrl}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B303B] bg-[#10131A] px-3 py-1.5 text-xs font-medium text-[#E4E4E7] hover:border-[#BEF43E]/50 hover:text-[#BEF43E] transition-colors"
              >
                Play {game.title}
              </Link>
            ))}
          </div>
        </section>

        {/* Related Categories & Popular Games */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-2">
          <section aria-labelledby="related-categories-heading" className="lg:col-span-4 space-y-4">
            <h2 id="related-categories-heading" className="font-heading text-xl font-bold text-white">
              Related Categories
            </h2>
            <div className="space-y-3">
              {relatedCats.map((rel) => (
                <Link
                  key={rel.slug}
                  href={`/games/${rel.slug}`}
                  className="group flex items-center justify-between rounded-2xl border border-[#2B303B] bg-[#171A22] p-4 hover:border-[#BEF43E]/50 transition-colors"
                >
                  <div className="space-y-1 pr-3">
                    <h3 className="text-sm font-bold text-white group-hover:text-[#BEF43E] transition-colors">
                      {rel.name}
                    </h3>
                    <p className="text-xs text-[#A1A1AA] line-clamp-2">{rel.shortLabel}</p>
                  </div>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-[#A1A1AA] group-hover:text-[#BEF43E] group-hover:translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </Link>
              ))}
            </div>
          </section>

          <section aria-labelledby="popular-games-heading" className="lg:col-span-8 space-y-4">
            <div className="flex items-center justify-between">
              <h2 id="popular-games-heading" className="font-heading text-xl font-bold text-white">
                Popular Games Across Bored?
              </h2>
              <Link
                href="/explore"
                className="text-xs font-semibold text-[#BEF43E] hover:underline"
              >
                View full directory
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {popularOtherGames.map((item) => (
                <ActivityCard key={item.slug} activity={item} />
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
