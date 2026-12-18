import "dotenv/config";
import { prisma } from "../src/lib/prisma";
import { ensureDatabaseExists } from "../src/lib/ensureDatabase";

/**
 * Clean database utility.
 *
 * Modes:
 *   pnpm run db:clean              -> Remove legacy static quiz questions & orphaned/demo user data; keep real accounts
 *   pnpm run db:clean -- --all     -> Wipe all tables completely (fresh empty database)
 */
async function main() {
  const wipeAll = process.argv.includes("--all");
  await ensureDatabaseExists();

  if (wipeAll) {
    console.log("Wiping ALL tables in MariaDB...");
    await prisma.bookmark.deleteMany();
    await prisma.rating.deleteMany();
    await prisma.userChallenge.deleteMany();
    await prisma.dailyChallenge.deleteMany();
    await prisma.userAchievement.deleteMany();
    await prisma.achievement.deleteMany();
    await prisma.gameResult.deleteMany();
    await prisma.quizResult.deleteMany();
    await prisma.userActivity.deleteMany();
    await prisma.question.deleteMany();
    await prisma.quiz.deleteMany();
    await prisma.activity.deleteMany();
    await prisma.session.deleteMany();
    await prisma.account.deleteMany();
    await prisma.user.deleteMany();
    console.log("All tables wiped cleanly. Run `pnpm run seed` to restore catalog metadata.");
    return;
  }

  console.log("Cleaning legacy static questions & demo/guest records (preserving real users)...");
  const deletedQuestions = await prisma.question.deleteMany();
  const deletedGuestGameResults = await prisma.gameResult.deleteMany({
    where: { userId: null },
  });
  const deletedGuestQuizResults = await prisma.quizResult.deleteMany({
    where: { userId: null },
  });
  const deletedDemoUsers = await prisma.user.deleteMany({
    where: {
      email: {
        in: [
          "admin@bored.app",
          "alex@example.com",
          "sam@example.com",
          "john@example.com",
        ],
      },
    },
  });

  console.log(
    `Cleaned: ${deletedQuestions.count} static questions, ` +
      `${deletedGuestGameResults.count} guest game results, ` +
      `${deletedGuestQuizResults.count} guest quiz results, ` +
      `${deletedDemoUsers.count} demo users.`
  );
}

main()
  .catch((err) => {
    console.error("db:clean failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
