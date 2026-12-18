import test from "node:test";
import assert from "node:assert/strict";
import { buildPageMetadata, canonicalUrl, HOME_FAQS, SITE_URL } from "../src/lib/seo";
import { getActivityImage } from "../src/lib/activityImages";
import {
  CATEGORY_LIST,
  getCategoryMeta,
  getGamesByCategory,
  getUnifiedCatalog,
} from "../src/lib/categoryCatalog";
import { getGameSeoGuide } from "../src/lib/gameSeoContent";
import { isMultiplayerOnlySlug } from "../src/lib/gameRegistry";
import robots from "../src/app/robots";
import sitemap from "../src/app/sitemap";

test("SEO helpers build clean canonical URLs and metadata", () => {
  assert.equal(canonicalUrl("/"), SITE_URL);
  assert.equal(canonicalUrl("/games/puzzle"), `${SITE_URL}/games/puzzle`);
  assert.equal(canonicalUrl("explore"), `${SITE_URL}/explore`);

  const indexed = buildPageMetadata({
    title: "Test Page",
    description: "Test description",
    path: "/explore",
  });
  assert.equal(indexed.alternates?.canonical, `${SITE_URL}/explore`);
  assert.deepEqual(indexed.robots, { index: true, follow: true });

  const privatePage = buildPageMetadata({
    title: "Admin",
    description: "Admin",
    path: "/admin",
    noindex: true,
  });
  assert.deepEqual(privatePage.robots, { index: false, follow: false });
});

test("Category catalog has deduplicated slugs and non-empty category hubs", () => {
  const unified = getUnifiedCatalog();
  const slugSet = new Set(unified.map((i) => i.slug));
  assert.equal(slugSet.size, unified.length, "Unified catalog must have no duplicate slugs");
  assert.ok(unified.length >= 75, `Expected full catalog, got ${unified.length}`);

  assert.equal(CATEGORY_LIST.length, 7);
  for (const cat of CATEGORY_LIST) {
    assert.ok(getCategoryMeta(cat.slug), `Missing meta for ${cat.slug}`);
    const games = getGamesByCategory(cat.slug);
    assert.ok(games.length > 0, `Category ${cat.slug} returned 0 games`);
  }
});

test("Sitemap only lists canonical indexable URLs without redirects or private routes", () => {
  const entries = sitemap();
  const urls = entries.map((e) => e.url);
  assert.equal(new Set(urls).size, urls.length, "Sitemap must have zero duplicate URLs");
  assert.ok(urls.includes(canonicalUrl("/experiences")), "Missing /experiences in sitemap");

  for (const cat of CATEGORY_LIST) {
    assert.ok(urls.includes(canonicalUrl(`/games/${cat.slug}`)), `Missing /games/${cat.slug}`);
  }

  for (const u of urls) {
    assert.ok(!u.includes("?"), `Sitemap URL must not include query strings: ${u}`);
    assert.ok(!u.includes("/room/"), `Sitemap must exclude /room/: ${u}`);
    assert.ok(!u.includes("/admin"), `Sitemap must exclude /admin: ${u}`);
    assert.ok(!u.includes("/profile"), `Sitemap must exclude /profile: ${u}`);
    assert.ok(!u.includes("/login"), `Sitemap must exclude /login: ${u}`);

    if (u.includes("/play/")) {
      const slug = u.split("/play/")[1];
      assert.equal(
        isMultiplayerOnlySlug(slug),
        false,
        `Online-only redirecting slug /play/${slug} must not appear in sitemap`
      );
    }
  }
});

test("Robots.txt disallows private routes and exposes sitemap", () => {
  const config = robots();
  assert.equal(config.sitemap, `${SITE_URL}/sitemap.xml`);
  const rules = Array.isArray(config.rules) ? config.rules[0] : config.rules;
  const disallowed = Array.isArray(rules.disallow) ? rules.disallow : [rules.disallow];
  assert.ok(disallowed.includes("/admin"));
  assert.ok(disallowed.includes("/room/"));
  assert.ok(disallowed.includes("/multiplayer/join/"));
});

test("Every catalog entry has unique title, H1, rules, controls, FAQs, and valid related links", () => {
  const catalog = getUnifiedCatalog();
  const validSlugs = new Set(catalog.map((i) => i.slug));
  const seenTitles = new Set<string>();
  const seenH1s = new Set<string>();

  for (const item of catalog) {
    const guide = getGameSeoGuide(item.slug);
    assert.ok(guide, `Missing SEO guide for ${item.slug}`);
    assert.ok(guide.seoTitle.length >= 20, `Short SEO title for ${item.slug}`);
    assert.ok(guide.metaDescription.length >= 50, `Short meta description for ${item.slug}`);
    assert.ok(guide.rules.length >= 3, `Expected rules for ${item.slug}`);
    assert.ok(guide.tips.length >= 2, `Expected tips for ${item.slug}`);
    assert.ok(guide.faqs.length >= 2, `Expected FAQs for ${item.slug}`);

    assert.ok(!seenTitles.has(guide.seoTitle), `Duplicate SEO title: ${guide.seoTitle}`);
    assert.ok(!seenH1s.has(guide.h1), `Duplicate H1: ${guide.h1}`);
    seenTitles.add(guide.seoTitle);
    seenH1s.add(guide.h1);

    for (const rel of guide.relatedSlugs) {
      assert.ok(validSlugs.has(rel), `Invalid related slug ${rel} on ${item.slug}`);
      assert.notEqual(rel, item.slug, `Self-referencing related slug on ${item.slug}`);
    }
  }
});

test("Catalog uses unique thumbnails per game and exposes complete FAQ", () => {
  const catalog = getUnifiedCatalog();
  const seenImages = new Map<string, string>();
  for (const item of catalog) {
    const img = getActivityImage(item);
    assert.ok(
      !seenImages.has(img),
      `Duplicate thumbnail ${img} shared by ${seenImages.get(img)} and ${item.slug}`
    );
    seenImages.set(img, item.slug);
  }
  assert.equal(HOME_FAQS.length, 10);
});
