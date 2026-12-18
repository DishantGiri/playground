import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { resolveDatabaseConfig } from "./ensureDatabase";

const dbConfig = resolveDatabaseConfig();
const dbKey = `${dbConfig.host}:${dbConfig.port}/${dbConfig.database}?u=${dbConfig.user}`;

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
  prismaKey: string | undefined;
};

function createPrismaClient() {
  const adapter = new PrismaMariaDb({
    host: dbConfig.host,
    user: dbConfig.user,
    password: dbConfig.password,
    database: dbConfig.database,
    port: dbConfig.port,
    connectionLimit: 10,
  });

  return new PrismaClient({
    adapter,
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });
}

export const prisma =
  globalForPrisma.prisma && globalForPrisma.prismaKey === dbKey
    ? globalForPrisma.prisma
    : createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
  globalForPrisma.prismaKey = dbKey;
}

export default prisma;
