import { execFile } from "node:child_process";
import path from "node:path";
import { promisify } from "node:util";
import mariadb from "mariadb";

const execFileAsync = promisify(execFile);

export interface ResolvedDbConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
}

const VALID_DB_NAME = /^[a-zA-Z0-9_]+$/;

/** Resolve MySQL/MariaDB settings from explicit env vars or DATABASE_URL. */
export function resolveDatabaseConfig(): ResolvedDbConfig {
  let urlHost: string | undefined;
  let urlPort: number | undefined;
  let urlUser: string | undefined;
  let urlPassword: string | undefined;
  let urlDatabase: string | undefined;

  if (process.env.DATABASE_URL) {
    try {
      const parsed = new URL(process.env.DATABASE_URL);
      urlHost = parsed.hostname || undefined;
      urlPort = parsed.port ? Number(parsed.port) : undefined;
      urlUser = parsed.username ? decodeURIComponent(parsed.username) : undefined;
      urlPassword = parsed.password ? decodeURIComponent(parsed.password) : undefined;
      const dbSegment = parsed.pathname.replace(/^\//, "").trim();
      urlDatabase = dbSegment || undefined;
    } catch {
      // Ignore invalid URL and fall back to explicit DATABASE_* variables
    }
  }

  const database = (process.env.DATABASE_NAME || urlDatabase || "bored_db").trim();
  if (!VALID_DB_NAME.test(database)) {
    throw new Error(`Invalid database identifier "${database}"`);
  }

  return {
    host: process.env.DATABASE_HOST || urlHost || "127.0.0.1",
    port: process.env.DATABASE_PORT
      ? Number(process.env.DATABASE_PORT)
      : urlPort || 3306,
    user: process.env.DATABASE_USER || urlUser || "root",
    password: process.env.DATABASE_PASSWORD ?? urlPassword ?? "",
    database,
  };
}

/**
 * Connect to the MySQL server without selecting a schema and create the
 * configured database if it does not yet exist.
 */
export async function ensureDatabaseExists(): Promise<{
  database: string;
  existingTables: number;
}> {
  const cfg = resolveDatabaseConfig();
  const conn = await mariadb.createConnection({
    host: cfg.host,
    port: cfg.port,
    user: cfg.user,
    password: cfg.password,
    connectTimeout: 5000,
  });

  try {
    await conn.query(
      `CREATE DATABASE IF NOT EXISTS \`${cfg.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
    );

    const rows = (await conn.query(
      "SELECT COUNT(*) AS tableCount FROM information_schema.tables WHERE table_schema = ?",
      [cfg.database]
    )) as Array<{ tableCount: number | bigint }>;

    const existingTables = Number(rows[0]?.tableCount ?? 0);
    return { database: cfg.database, existingTables };
  } finally {
    await conn.end();
  }
}

declare global {
  var __dbEnsurePromise: Promise<void> | undefined;
}

/**
 * Auto-create database on boot if absent, push Prisma schema strictly when
 * the database has 0 tables, and sync initial catalog data on a fresh DB.
 */
export function ensureDatabaseReady(): Promise<void> {
  if (process.env.NEXT_PHASE === "phase-production-build") {
    return Promise.resolve();
  }

  if (!globalThis.__dbEnsurePromise) {
    globalThis.__dbEnsurePromise = (async () => {
      try {
        const { database, existingTables } = await ensureDatabaseExists();
        if (existingTables === 0) {
          const cwd = process.cwd();
          const prismaBin = path.join(cwd, "node_modules", ".bin", "prisma");
          await execFileAsync(prismaBin, ["db", "push"], { cwd });
          const tsxBin = path.join(cwd, "node_modules", ".bin", "tsx");
          await execFileAsync(tsxBin, ["prisma/seed.ts"], { cwd });
          const { syncImplementedArcadeGamesToDb } = await import(
            "./syncArcadeCatalog"
          );
          await syncImplementedArcadeGamesToDb();
          console.log(
            `[db-init] Created database "${database}", pushed schema, and seeded initial data.`
          );
        } else {
          const { syncImplementedArcadeGamesToDb } = await import(
            "./syncArcadeCatalog"
          );
          await syncImplementedArcadeGamesToDb();
        }
      } catch (err) {
        console.warn(
          "[db-init] Automatic database initialization skipped or failed:",
          err instanceof Error ? err.message : err
        );
      }
    })();
  }

  return globalThis.__dbEnsurePromise;
}
