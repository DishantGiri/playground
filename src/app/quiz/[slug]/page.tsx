import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { QuizPlayer } from "@/components/quizzes/QuizPlayer";
import { GameShell } from "@/components/game/GameShell";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function QuizPage({ params }: PageProps) {
  const { slug } = await params;

  const quiz = await prisma.quiz.findUnique({
    where: { slug },
    include: {
      questions: true,
    },
  });

  if (!quiz) {
    notFound();
  }

  return <GameShell key={slug} slug={slug} title={quiz.title} quiz objective={`Answer ${quiz.questions.length} questions with ${quiz.timeLimit} seconds per question.`}>
    <QuizPlayer quiz={quiz} />
  </GameShell>
}
