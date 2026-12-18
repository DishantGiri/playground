import { NextResponse } from "next/server";
import { z } from "zod";
import {
  fetchGkQuestions,
  GK_CATEGORIES,
  type GkCategoryKey,
  type GkDifficulty,
} from "@/lib/gkTrivia";

const validCategories = new Set<string>(GK_CATEGORIES.map((c) => c.key));

const querySchema = z.object({
  difficulty: z.enum(["easy", "medium", "hard", "mixed"]).default("mixed"),
  category: z
    .string()
    .default("all")
    .transform((val) => (validCategories.has(val) ? (val as GkCategoryKey) : "all")),
  amount: z.coerce.number().int().min(1).max(25).default(10),
});

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const parsed = querySchema.safeParse({
      difficulty: url.searchParams.get("difficulty") ?? "mixed",
      category: url.searchParams.get("category") ?? "all",
      amount: url.searchParams.get("amount") ?? "10",
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid GK query parameters." },
        { status: 400 }
      );
    }

    const { difficulty, category, amount } = parsed.data;
    const result = await fetchGkQuestions({
      difficulty: difficulty as GkDifficulty,
      category,
      amount,
    });

    return NextResponse.json({
      questions: result.questions,
      source: result.source,
      difficulty,
      category,
      attribution: "Questions powered by Open Trivia DB (CC BY-SA 4.0)",
    });
  } catch (err) {
    console.error("GK questions route error:", err);
    return NextResponse.json(
      { error: "Failed to load GK questions." },
      { status: 500 }
    );
  }
}
