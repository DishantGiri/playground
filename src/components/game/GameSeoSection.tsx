import React from "react";
import Link from "next/link";
import {
  ArrowUp,
  ChevronRight,
  Gamepad2,
  HelpCircle,
  Lightbulb,
  Target,
  Trophy,
  Users,
} from "lucide-react";
import { getCategoryMeta, getUnifiedCatalog } from "@/lib/categoryCatalog";
import { getGameSeoGuide } from "@/lib/gameSeoContent";
import { canonicalUrl, SITE_NAME } from "@/lib/seo";
import { ActivityCard } from "@/components/activities/ActivityCard";

interface GameSeoSectionProps {
  slug: string;
  title: string;
  canonicalPath: string;
  thumbnail: string;
  difficulty?: string;
  estimatedTime?: string;
}

export function GameSeoSection({
  slug,
  title,
  canonicalPath,
  thumbnail,
  difficulty,
  estimatedTime,
}: GameSeoSectionProps) {
  const guide = getGameSeoGuide(slug);
  if (!guide) return null;
  const categoryMeta = getCategoryMeta(guide.primaryCategory);
  const catalog = getUnifiedCatalog();

  const bySlug = new Map(catalog.map((item) => [item.slug, item]));
  const relatedItems = guide.relatedSlugs
    .map((s) => bySlug.get(s))
    .filter((item): item is NonNullable<typeof item> => Boolean(item))
    .slice(0, 4);

  const pageUrl = canonicalUrl(canonicalPath);
  const thumbUrl = thumbnail.startsWith("http")
    ? thumbnail
    : `${canonicalUrl("/")}${thumbnail.startsWith("/") ? "" : "/"}${thumbnail}`;

  const videoGameJsonLd = {
    "@context": "https://schema.org",
    "@type": "VideoGame",
    name: title,
    description: guide.metaDescription,
    url: pageUrl,
    image: thumbUrl,
    genre: categoryMeta?.name ?? "Browser Game",
    gamePlatform: "Web Browser",
    operatingSystem: "Any",
    applicationCategory: "Game",
    isAccessibleForFree: true,
    playMode: guide.onlineGameId ? ["SinglePlayer", "MultiPlayer"] : ["SinglePlayer"],
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      url: canonicalUrl("/"),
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
        name: categoryMeta?.name ?? "Games",
        item: canonicalUrl(`/games/${guide.primaryCategory}`),
      },
      {
        "@type": "ListItem",
        position: 3,
        name: title,
        item: pageUrl,
      },
    ],
  };

  return (
    <article
      id="game-guide"
      aria-labelledby="game-seo-h1"
      className="game-seo-guide mx-auto w-full max-w-[1100px] mt-8 mb-6 px-2 sm:px-4 text-white space-y-6"
    >
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(videoGameJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      {/* Breadcrumb & Hero Summary Card */}
      <div className="rounded-3xl border border-[#2B303B] bg-[#131722] p-6 sm:p-8 space-y-4">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-[#A1A1AA]">
          <Link href="/" className="hover:text-white transition-colors">
            Home
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#52525B]" aria-hidden="true" />
          <Link
            href={`/games/${guide.primaryCategory}`}
            className="hover:text-[#BEF43E] transition-colors"
          >
            {categoryMeta?.name ?? "Games"}
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#52525B]" aria-hidden="true" />
          <span className="text-white font-medium">{title}</span>
        </nav>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {categoryMeta && (
            <Link
              href={`/games/${categoryMeta.slug}`}
              className="rounded-full border border-[#2B303B] bg-[#1A1F2B] px-3 py-1 text-xs font-semibold text-[#BEF43E] hover:border-[#BEF43E]/50 transition-colors"
            >
              {categoryMeta.name}
            </Link>
          )}
          {difficulty && (
            <span className="rounded-full border border-[#2B303B] bg-[#1A1F2B] px-3 py-1 text-xs font-medium text-[#CBD5E1]">
              {difficulty}
            </span>
          )}
          {estimatedTime && (
            <span className="rounded-full border border-[#2B303B] bg-[#1A1F2B] px-3 py-1 text-xs font-medium text-[#CBD5E1]">
              {estimatedTime}
            </span>
          )}
          {guide.onlineGameId && (
            <span className="rounded-full border border-[#BEF43E]/30 bg-[#BEF43E]/10 px-3 py-1 text-xs font-semibold text-[#BEF43E]">
              Multiplayer Available
            </span>
          )}
        </div>

        <div className="space-y-2">
          <h1
            id="game-seo-h1"
            className="font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight text-white"
          >
            {guide.h1}
          </h1>
          <p className="text-base sm:text-lg font-semibold text-[#BEF43E]">
            {guide.heroHeading} — <span className="text-[#CBD5E1] font-normal">{guide.subtitle}</span>
          </p>
        </div>

        <p className="text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-4xl">
          {guide.intro}
        </p>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <a
            href="#game-top"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-[#BEF43E] px-5 text-sm font-bold text-[#090B10] hover:bg-[#CCFF52] transition-colors"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
            Play {title}
          </a>

          {guide.onlineGameId && (
            <Link
              href={`/multiplayer?game=${guide.onlineGameId}`}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#BEF43E]/40 bg-[#1B2214] px-5 text-sm font-bold text-[#BEF43E] hover:bg-[#243018] transition-colors"
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              Invite Friends Online
            </Link>
          )}

          <Link
            href={`/games/${guide.primaryCategory}`}
            className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#2B303B] bg-[#1A1F2B] px-4 text-sm font-semibold text-white hover:bg-[#232938] transition-colors"
          >
            More {categoryMeta?.name ?? "Games"}
          </Link>
        </div>
      </div>

      {/* Rules, Objective, Controls, Strategy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-3xl border border-[#2B303B] bg-[#131722] p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-white">
            <Target className="h-4 w-4 text-[#BEF43E]" aria-hidden="true" />
            <h2>Objective &amp; Rules</h2>
          </div>
          <p className="text-sm text-[#CBD5E1] leading-relaxed">{guide.objective}</p>
          <ol className="space-y-2.5 text-sm text-[#A1A1AA] list-decimal pl-5">
            {guide.rules.map((rule) => (
              <li key={rule} className="leading-relaxed">
                {rule}
              </li>
            ))}
          </ol>
          <div className="rounded-2xl border border-[#2B303B] bg-[#0E1119] p-4 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#BEF43E]">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              Winning a Match
            </div>
            <p className="text-xs sm:text-sm text-[#CBD5E1] leading-relaxed">{guide.winCondition}</p>
          </div>
        </section>

        <section className="rounded-3xl border border-[#2B303B] bg-[#131722] p-6 space-y-5">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Gamepad2 className="h-4 w-4 text-[#BEF43E]" aria-hidden="true" />
              <h2>Controls &amp; Modes</h2>
            </div>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">{guide.controls}</p>
            <p className="text-sm text-[#A1A1AA] leading-relaxed">{guide.modesSummary}</p>
          </div>

          <div className="border-t border-[#2B303B] pt-4 space-y-2.5">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <Lightbulb className="h-4 w-4 text-[#FBBF24]" aria-hidden="true" />
              <h2>Tips &amp; Strategy</h2>
            </div>
            <ul className="space-y-2 text-sm text-[#A1A1AA] list-disc pl-5">
              {guide.tips.map((tip) => (
                <li key={tip} className="leading-relaxed">
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* Game-Specific FAQ */}
      <section className="rounded-3xl border border-[#2B303B] bg-[#131722] p-6 sm:p-7 space-y-4">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <HelpCircle className="h-4 w-4 text-[#BEF43E]" aria-hidden="true" />
          <h2>{title} FAQ</h2>
        </div>
        <dl className="divide-y divide-[#2B303B]">
          {guide.faqs.map((faq) => (
            <div key={faq.question} className="py-3 first:pt-0 last:pb-0 space-y-1">
              <dt className="text-sm font-semibold text-white">{faq.question}</dt>
              <dd className="text-xs sm:text-sm text-[#A1A1AA] leading-relaxed">{faq.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Related Games */}
      {relatedItems.length > 0 && (
        <section className="space-y-4 pt-1">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-heading text-lg sm:text-xl font-bold text-white">
              Similar Games on Bored?
            </h2>
            <Link
              href={`/games/${guide.primaryCategory}`}
              className="text-xs font-semibold text-[#BEF43E] hover:underline"
            >
              Browse {categoryMeta?.name ?? "All Games"}
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {relatedItems.map((item) => (
              <ActivityCard key={`rel-${item.slug}`} activity={item} />
            ))}
          </div>
        </section>
      )}
    </article>
  );
}
