/** Stops the demo seed from running against a real database by accident. */
export function assertSeedAllowed(): void {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error("DATABASE_URL is not set.");
  }
  const host = new URL(url).hostname;
  const isLocal = ["localhost", "127.0.0.1", "::1", "[::1]"].includes(host);
  if (!isLocal && process.env.ALLOW_DEMO_SEED !== "true") {
    throw new Error(
      `Refusing to seed ${host}: it is not a local database. If this really is the demo database, run again with ALLOW_DEMO_SEED=true.`,
    );
  }
}

/** Set DATABASE_SSL=true when connecting from outside Render's private network. */
export function sslOption() {
  return process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: false } : undefined;
}