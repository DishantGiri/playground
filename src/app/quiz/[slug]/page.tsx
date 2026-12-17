import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { QuizPlayer } from "@/components/quizzes/QuizPlayer";
import { Clock, HelpCircle } from "lucide-react";
import { getQuizIcon } from "@/lib/icons";
import { BackToArenaLink } from "@/components/layout/BackToArenaLink";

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

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 w-full space-y-6">
      <div className="space-y-4">
        <BackToArenaLink />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#171B24] border border-[#2A3140] flex items-center justify-center shrink-0">
              {getQuizIcon(quiz.slug, "w-6 h-6 text-[#A3E635]")}
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#818CF8] bg-[#818CF8]/15 px-2.5 py-0.5 rounded-lg border border-[#818CF8]/30">
                  {quiz.category}
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-[#FBBF24] bg-[#FBBF24]/15 px-2.5 py-0.5 rounded-lg border border-[#FBBF24]/30">
                  {quiz.difficulty}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC] tracking-tight">
                {quiz.title}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold text-[#94A3B8] bg-[#171B24] px-3.5 py-2.5 rounded-xl border border-[#2A3140] shrink-0">
            <span className="flex items-center gap-1 font-mono">
              <HelpCircle className="w-3.5 h-3.5 text-[#A3E635]" />
              {quiz.questions.length} Qs
            </span>
            <span className="text-[#2A3140]">•</span>
            <span className="flex items-center gap-1 font-mono">
              <Clock className="w-3.5 h-3.5 text-[#818CF8]" />
              {quiz.timeLimit}s / Q
            </span>
          </div>
        </div>
      </div>

      <div className="game-arena-surface">
        <QuizPlayer quiz={quiz} />
      </div>
    </div>
  );
}
