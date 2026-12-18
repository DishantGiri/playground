import { NextRequest, NextResponse } from "next/server";
import { fetchJokeBatch, type JokeFeedSource } from "@/lib/dadJokes";

export const dynamic = "force-dynamic";

function parseSource(raw: string | null): JokeFeedSource {
  if (raw === "official" || raw === "curated" || raw === "dadjoke") {
    return raw;
  }
  return "dadjoke";
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const source = parseSource(searchParams.get("source"));
  const pageParam = searchParams.get("page");
  const parsedPage = pageParam ? Number.parseInt(pageParam, 10) : undefined;
  const page = parsedPage && Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : undefined;
  const excludeRaw = searchParams.get("exclude");
  const excludeIds = excludeRaw
    ? excludeRaw
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean)
        .slice(0, 120)
    : [];

  const batch = await fetchJokeBatch(source, { page, excludeIds });

  return NextResponse.json(batch, {
    status: 200,
    headers: {
      "Cache-Control": "no-store",
    },
  });
}
