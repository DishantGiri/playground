import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { QuizPlayer } from "@/components/quizzes/QuizPlayer";
import { GameShell } from "@/components/game/GameShell";
import { QUIZ_CATALOG, getDynamicQuizMeta } from "@/lib/quizCatalog";

export const revalidate = 3600;
export const dynamicParams = true;

export function generateStaticParams() {
  return QUIZ_CATALOG.map((q) => ({ slug: q.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function QuizPage({ params }: PageProps) {
  const { slug } = await params;
  const meta = getDynamicQuizMeta(slug);

  if (meta) {
    return (
      <GameShell
        key={slug}
        slug={slug}
        title={meta.title}
        quiz
        objective={`Answer 8 live API-powered questions with ${meta.timeLimit} seconds per question.`}
      >
        <QuizPlayer
          quiz={{
            id: meta.id,
            title: meta.title,
            slug: meta.slug,
            description: meta.description,
            timeLimit: meta.timeLimit,
            thumbnail: meta.thumbnail,
            questions: [],
          }}
        />
      </GameShell>
    );
  }

  // Fallback for custom DB-created quizzes outside dynamic catalog
  let dbQuiz = null;
  try {
    dbQuiz = await prisma.quiz.findUnique({
      where: { slug },
      include: { questions: true },
    });
  } catch {
    dbQuiz = null;
  }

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
