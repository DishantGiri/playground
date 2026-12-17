/**
 * Runs once when the Next.js Node.js server boots to ensure the MySQL database
 * exists and has its initial schema pushed if starting from a fresh instance.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { ensureDatabaseReady } = await import("./lib/ensureDatabase");
    await ensureDatabaseReady();
  }
}
