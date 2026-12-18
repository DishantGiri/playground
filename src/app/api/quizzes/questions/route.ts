import { NextRequest, NextResponse } from "next/server";
import { generateDynamicQuizRound } from "@/lib/dynamicQuizzes";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug") || "general-knowledge-quiz";
  const amountRaw = Number.parseInt(searchParams.get("amount") || "8", 10);
  const amount = Number.isFinite(amountRaw) ? amountRaw : 8;

  const round = await generateDynamicQuizRound(slug, amount);
  if (!round) {
    return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  }

  return NextResponse.json(
    {
      quiz: {
        id: round.meta.id,
        slug: round.meta.slug,
        title: round.meta.title,
        description: round.meta.description,
        category: round.meta.category,
        difficulty: round.meta.difficulty,
        timeLimit: round.meta.timeLimit,
        thumbnail: round.meta.thumbnail,
      },
      questions: round.questions,
      roundToken: round.roundToken,
      source: round.source,
    },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}
