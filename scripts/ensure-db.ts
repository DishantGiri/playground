import "dotenv/config";
import { ensureDatabaseExists, ensureDatabaseReady } from "../src/lib/ensureDatabase";

const createOnly = process.argv.includes("--create-only");

async function run() {
  if (createOnly) {
    const res = await ensureDatabaseExists();
    console.log(
      `[db-init] Database "${res.database}" verified (tables: ${res.existingTables}).`
    );
    return;
  }

  await ensureDatabaseReady();
}

run().catch((err) => {
  console.error("[db-init] Failed:", err);
  process.exit(1);
});
