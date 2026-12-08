import { execSync } from "node:child_process";
import pg from "pg";
import { assertTestDatabase, testDatabaseUrl } from "./test-env.js";

/** Runs once before all test files: creates the test database if needed and applies the migrations. */
export async function setup() {
  const url = testDatabaseUrl();
  const name = assertTestDatabase(url);

  const admin = new URL(url);
  admin.pathname = "/postgres";
  admin.search = "";

  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    const found = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [name]);
    if (found.rowCount === 0) {
      await client.query(`CREATE DATABASE "${name}"`);
    }
  } finally {
    await client.end();
  }

  execSync("npx prisma migrate deploy", {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: url },
  });
}