import { PrismaClient } from "@prisma/client";

declare global {
  // eslint-disable-next-line no-var
  var prismaGlobal: PrismaClient;
}

const TRANSIENT_PRISMA_CODES = new Set([
  "P1001",
  "P1002",
  "P1008",
  "P1017",
  "P2024",
]);

const RETRY_DELAYS_MS = [400, 1000, 2000];

function buildDatabaseUrl(rawUrl?: string): string | undefined {
  if (!rawUrl || !/^postgres(ql)?:\/\//i.test(rawUrl)) {
    return rawUrl;
  }
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.searchParams.has("connect_timeout")) {
      parsed.searchParams.set("connect_timeout", "15");
    }
    if (
      parsed.hostname.includes("-pooler.") &&
      !parsed.searchParams.has("pgbouncer")
    ) {
      parsed.searchParams.set("pgbouncer", "true");
    }
    if (
      parsed.hostname.endsWith(".neon.tech") &&
      !parsed.searchParams.has("sslmode")
    ) {
      parsed.searchParams.set("sslmode", "require");
    }
    return parsed.toString();
  } catch {
    return rawUrl;
  }
}

function isTransientPrismaError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: unknown; name?: unknown; message?: unknown };
  if (typeof err.code === "string" && TRANSIENT_PRISMA_CODES.has(err.code)) {
    return true;
  }
  if (err.name === "PrismaClientInitializationError") {
    return true;
  }
  const msg = typeof err.message === "string" ? err.message.toLowerCase() : "";
  return (
    msg.includes("can't reach database server") ||
    msg.includes("server has closed the connection") ||
    msg.includes("connection terminated unexpectedly") ||
    msg.includes("timed out") ||
    msg.includes("econnreset") ||
    msg.includes("etimedout") ||
    msg.includes("socket hang up")
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createPrismaClient(): PrismaClient {
  const url = buildDatabaseUrl(process.env.DATABASE_URL);
  const baseClient = new PrismaClient(
    url ? { datasources: { db: { url } } } : undefined,
  );

  const extended = baseClient.$extends({
    query: {
      $allModels: {
        async $allOperations({ args, query }) {
          for (let attempt = 0; ; attempt++) {
            try {
              return await query(args);
            } catch (error) {
              if (
                attempt >= RETRY_DELAYS_MS.length ||
                !isTransientPrismaError(error)
              ) {
                throw error;
              }
              await sleep(RETRY_DELAYS_MS[attempt]);
            }
          }
        },
      },
    },
  });

  return extended as unknown as PrismaClient;
}

if (process.env.NODE_ENV !== "production") {
  if (!global.prismaGlobal) {
    global.prismaGlobal = createPrismaClient();
  }
}

const prisma = global.prismaGlobal ?? createPrismaClient();

export default prisma;
