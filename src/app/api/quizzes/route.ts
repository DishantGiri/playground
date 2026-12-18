import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { QUIZ_CATALOG } from "@/lib/dynamicQuizzes";

export async function GET() {
  try {
    const grouped = await prisma.quizResult.groupBy({
      by: ["quizId"],
      _count: { _all: true },
    });

    const resultCountsById = new Map(
      grouped.map((row) => [row.quizId, row._count._all])
    );

    const quizzes = QUIZ_CATALOG.map((meta) => ({
      id: meta.id,
      slug: meta.slug,
      title: meta.title,
      description: meta.description,
      category: meta.category,
      difficulty: meta.difficulty,
      timeLimit: meta.timeLimit,
      thumbnail: meta.thumbnail,
      _count: {
        questions: 8,
        results: resultCountsById.get(meta.id) ?? 0,
      },
    }));

    return NextResponse.json({ quizzes });
  } catch (error) {
    console.error("Quizzes fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch quizzes" },
      { status: 500 }
    );
  }
}
