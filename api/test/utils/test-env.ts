import "dotenv/config";

/** The database used by the end-to-end tests. It is never the development database. */
export function testDatabaseUrl(): string {
  const explicit = process.env.TEST_DATABASE_URL;
  if (explicit) {
    return explicit;
  }
  const base = process.env.DATABASE_URL;
  if (!base) {
    throw new Error("DATABASE_URL is not set. Create api/.env first.");
  }
  const url = new URL(base);
  url.pathname = "/school_fees_test";
  return url.toString();
}

/** Refuses to continue unless the database name ends in _test. Returns the name. */
export function assertTestDatabase(url: string): string {
  const name = decodeURIComponent(new URL(url).pathname.replace(/^\//, ""));
  if (!name.endsWith("_test")) {
    throw new Error(
      `Refusing to run: the database "${name}" is not a test database. Its name must end with _test.`,
    );
  }
  return name;
}