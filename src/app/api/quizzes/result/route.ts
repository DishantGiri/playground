import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { awardUserPointsAndCheckAchievements, POINTS_CONFIG } from "@/lib/gamification";
import { getDynamicQuizMeta, verifyDynamicRoundToken } from "@/lib/dynamicQuizzes";

const QuizSubmitSchema = z.object({
  quizSlug: z.string(),
  answers: z.record(z.string(), z.number().int().nonnegative()),
  roundToken: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.id;

    const body = await req.json();
    const parsed = QuizSubmitSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid quiz submission payload", details: parsed.error.issues },
        { status: 400 }
      );
    }

    const { quizSlug, answers, roundToken } = parsed.data;
    const dynamicMeta = getDynamicQuizMeta(quizSlug);

    let quiz = await prisma.quiz.findUnique({
      where: { slug: quizSlug },
      include: { questions: true },
    });

    if (!quiz && dynamicMeta) {
      quiz = await prisma.quiz.upsert({
        where: { slug: dynamicMeta.slug },
        create: {
          id: dynamicMeta.id,
          slug: dynamicMeta.slug,
          title: dynamicMeta.title,
          description: dynamicMeta.description,
          category: dynamicMeta.category,
          difficulty: dynamicMeta.difficulty,
          timeLimit: dynamicMeta.timeLimit,
          thumbnail: dynamicMeta.thumbnail,
        },
        update: {},
        include: { questions: true },
      });
    }

    if (!quiz) {
      return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
    }

    const reviewDetails: Array<{
      questionId: string;
      question: string;
      selected: number | undefined;
      correct: number;
      isCorrect: boolean;
      explanation: string | null;
    }> = [];

    let correctCount = 0;
    let totalQuestions = 0;

    if (roundToken) {
      const verifiedAnswers = verifyDynamicRoundToken(roundToken, quizSlug);
      if (!verifiedAnswers) {
        return NextResponse.json(
          { error: "Invalid or expired quiz round token" },
          { status: 400 }
        );
      }

      const entries = Object.entries(verifiedAnswers);
      totalQuestions = entries.length;
      if (totalQuestions === 0) {
        return NextResponse.json({ error: "Quiz round has no questions" }, { status: 400 });
      }

      for (const [questionId, truth] of entries) {
        const userSelected = answers[questionId];
        const isCorrect = userSelected === truth.correctAnswer;
        if (isCorrect) correctCount += 1;

        reviewDetails.push({
          questionId,
          question: truth.question,
          selected: userSelected,
          correct: truth.correctAnswer,
          isCorrect,
          explanation: truth.explanation,
        });
      }
    } else {
      const answeredKeys = Object.keys(answers);
      const relevantQuestions =
        answeredKeys.length > 0
          ? quiz.questions.filter((q) => answeredKeys.includes(q.id))
          : quiz.questions;

      totalQuestions = relevantQuestions.length;
      if (totalQuestions === 0) {
        return NextResponse.json({ error: "Quiz has no questions" }, { status: 400 });
      }

      for (const q of relevantQuestions) {
        const userSelected = answers[q.id];
        const isCorrect = userSelected === q.correctAnswer;
        if (isCorrect) correctCount += 1;

        reviewDetails.push({
          questionId: q.id,
          question: q.question,
          selected: userSelected,
          correct: q.correctAnswer,
          isCorrect,
          explanation: q.explanation,
        });
      }
    }

    const accuracy = Math.round((correctCount / totalQuestions) * 100);
    const isPerfect = correctCount === totalQuestions;

    let pointsEarned = correctCount * 10;
    if (isPerfect) {
      pointsEarned += POINTS_CONFIG.PERFECT_QUIZ;
    } else {
      pointsEarned += POINTS_CONFIG.COMPLETE_QUIZ;
    }

    await prisma.quizResult.create({
      data: {
        userId: userId || null,
        quizId: quiz.id,
        score: correctCount,
        totalQuestions,
        accuracy,
        pointsEarned,
      },
    });

    const totalPreviousResults = await prisma.quizResult.count({
      where: { quizId: quiz.id },
    });
    const lowerResults = await prisma.quizResult.count({
      where: { quizId: quiz.id, score: { lt: correctCount } },
    });

    const percentile =
      totalPreviousResults > 1
        ? Math.min(99, Math.max(15, Math.round((lowerResults / totalPreviousResults) * 100)))
        : Math.round((correctCount / totalQuestions) * 90);

    let gamificationResult = null;
    if (userId) {
      gamificationResult = await awardUserPointsAndCheckAchievements(
        userId,
        pointsEarned,
        {
          isPerfectQuiz: isPerfect,
        }
      );
    }

    return NextResponse.json({
      score: correctCount,
      totalQuestions,
      accuracy,
      pointsEarned,
      percentile,
      reviewDetails,
      gamification: gamificationResult,
    });
  } catch (error) {
    console.error("Quiz evaluation error:", error);
    return NextResponse.json(
      { error: "Failed to evaluate quiz submission" },
      { status: 500 }
    );
  }
}
