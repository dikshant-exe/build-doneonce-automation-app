/** Create or upgrade the SQLite tables when the server starts. */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { logError } = await import("@/lib/log");
  process.on("unhandledRejection", (err) => logError("Unhandled problem", err));
  process.on("uncaughtException", (err) => logError("Unexpected crash", err));
  const { migrate } = await import("drizzle-orm/libsql/migrator");
  const { db } = await import("@/db");
  await migrate(db, { migrationsFolder: "drizzle" });
  const { recoverOutbox } = await import("@/lib/email/outbox");
  await recoverOutbox();
  const { reconcileInterruptedRuns } = await import("@/lib/runtime/runner");
  await reconcileInterruptedRuns();
  const { runDue } = await import("@/lib/schedule");
  setInterval(() => void runDue().catch((err) => logError("Repeat check failed", err)), 30_000).unref();
}
