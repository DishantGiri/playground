import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { QuizPlayer } from "@/components/quizzes/QuizPlayer";
import { GameShell } from "@/components/game/GameShell";
import {
  generateDynamicQuizRound,
  getDynamicQuizMeta,
} from "@/lib/dynamicQuizzes";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function QuizPage({ params }: PageProps) {
  const { slug } = await params;
  const meta = getDynamicQuizMeta(slug);

  if (meta) {
    const round = await generateDynamicQuizRound(slug, 8);
    if (!round) notFound();

    return (
      <GameShell
        key={slug}
        slug={slug}
        title={round.meta.title}
        quiz
        objective={`Answer ${round.questions.length} live API-powered questions with ${round.meta.timeLimit} seconds per question.`}
      >
        <QuizPlayer
          quiz={{
            id: round.meta.id,
            title: round.meta.title,
            slug: round.meta.slug,
            description: round.meta.description,
            timeLimit: round.meta.timeLimit,
            thumbnail: round.meta.thumbnail,
            questions: round.questions,
            roundToken: round.roundToken,
            source: round.source,
          }}
        />
      </GameShell>
    );
  }

  // Fallback for any custom DB-created quiz outside dynamic catalog
  const dbQuiz = await prisma.quiz.findUnique({
    where: { slug },
    include: { questions: true },
  });

  if (!dbQuiz) {
    notFound();
  }

  return (
    <GameShell
      key={slug}
      slug={slug}
      title={dbQuiz.title}
      quiz
      objective={`Answer ${dbQuiz.questions.length} questions with ${dbQuiz.timeLimit} seconds per question.`}
    >
      <QuizPlayer
        quiz={{
          id: dbQuiz.id,
          title: dbQuiz.title,
          slug: dbQuiz.slug,
          description: dbQuiz.description,
          timeLimit: dbQuiz.timeLimit,
          thumbnail: dbQuiz.thumbnail,
          questions: dbQuiz.questions.map((q) => {
            let parsedOpts: string[] = [];
            try {
              parsedOpts = JSON.parse(q.optionsJson) as string[];
            } catch {
              parsedOpts = [];
            }
            return {
              id: q.id,
              question: q.question,
              options: parsedOpts,
              points: q.points,
            };
          }),
        }}
      />
    </GameShell>
  );
}
