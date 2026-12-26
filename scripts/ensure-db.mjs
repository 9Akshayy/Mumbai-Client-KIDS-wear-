import { execSync } from "node:child_process";

const dbUrl = process.env.DATABASE_URL?.trim();

if (!dbUrl) {
  console.log("[ensure-db] DATABASE_URL is not set; skipping automatic db push/seed.");
  process.exit(0);
}

try {
  console.log("[ensure-db] DATABASE_URL detected. Syncing Prisma schema...");
  execSync("npx prisma db push --skip-generate", { stdio: "inherit" });
  console.log("[ensure-db] Ensuring database seed data...");
  execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
  console.log("[ensure-db] Database schema and seed verified.");
} catch (err) {
  const msg = err instanceof Error ? err.message : String(err);
  console.warn(`[ensure-db] Database sync skipped or failed during build: ${msg}`);
  // Do not fail pure build if DB is unreachable from build sandbox
  process.exit(0);
}
