import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { QuizPlayer } from "@/components/quizzes/QuizPlayer";
import { GameShell } from "@/components/game/GameShell";
import { GameSeoSection } from "@/components/game/GameSeoSection";
import { QUIZ_CATALOG, getDynamicQuizMeta } from "@/lib/quizCatalog";
import { MASTER_PLAY_GAME_SLUGS } from "@/lib/gameRegistry";
import { getActivityImage } from "@/lib/activityImages";
import { getGameSeoGuide } from "@/lib/gameSeoContent";
import { buildPageMetadata } from "@/lib/seo";

export const revalidate = 3600;
export const dynamicParams = true;

export function generateStaticParams() {
  return QUIZ_CATALOG.map((q) => ({ slug: q.slug }));
}

interface PageProps {
  params: Promise<{ slug: string }>;
}

function canonicalQuizPath(slug: string): string {
  return MASTER_PLAY_GAME_SLUGS.has(slug) ? `/play/${slug}` : `/quiz/${slug}`;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const meta = getDynamicQuizMeta(slug);

  if (meta) {
    const guide = getGameSeoGuide(slug);
    return buildPageMetadata({
      title: guide?.seoTitle || `${meta.title} — Online Quiz | Bored?`,
      description: guide?.metaDescription || meta.description,
      path: canonicalQuizPath(slug),
      image: getActivityImage({
        slug: meta.slug,
        thumbnail: meta.thumbnail,
      }),
    });
  }

  let dbQuiz = null;
  try {
    dbQuiz = await prisma.quiz.findUnique({ where: { slug } });
  } catch {
    dbQuiz = null;
  }

  if (!dbQuiz) {
    return buildPageMetadata({
      title: "Quiz Not Found | Bored?",
      description: "Explore free online trivia quizzes on Bored?.",
      path: `/quiz/${slug}`,
      noindex: true,
    });
  }

  const guide = getGameSeoGuide(slug);
  return buildPageMetadata({
    title: `${dbQuiz.title} — Play ${dbQuiz.title} Online | Bored?`,
    description: dbQuiz.description || guide?.metaDescription || `Play ${dbQuiz.title} online free on Bored?.`,
    path: `/quiz/${slug}`,
    image: getActivityImage({
      slug: dbQuiz.slug,
      thumbnail: dbQuiz.thumbnail,
    }),
  });
}

export default async function QuizPage({ params }: PageProps) {
  const { slug } = await params;
  const meta = getDynamicQuizMeta(slug);

  if (meta) {
    const thumb = getActivityImage({
      slug: meta.slug,
      thumbnail: meta.thumbnail,
    });
    const canonicalPath = canonicalQuizPath(slug);

    return (
      <GameShell
        key={slug}
        slug={slug}
        title={meta.title}
        quiz
        objective={`Answer 8 live API-powered questions with ${meta.timeLimit} seconds per question.`}
        guide={
          <GameSeoSection
            slug={slug}
            title={meta.title}
            canonicalPath={canonicalPath}
            thumbnail={thumb}
            estimatedTime="2 min"
          />
        }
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

  const thumb = getActivityImage({
    slug: dbQuiz.slug,
    thumbnail: dbQuiz.thumbnail,
  });

  return (
    <GameShell
      key={slug}
      slug={slug}
      title={dbQuiz.title}
      quiz
      objective={`Answer ${dbQuiz.questions.length} questions with ${dbQuiz.timeLimit} seconds per question.`}
      guide={
        <GameSeoSection
          slug={slug}
          title={dbQuiz.title}
          canonicalPath={`/quiz/${slug}`}
          thumbnail={thumb}
          estimatedTime="2–3 min"
        />
      }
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
