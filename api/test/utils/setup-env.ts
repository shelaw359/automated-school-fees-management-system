import { assertTestDatabase, testDatabaseUrl } from "./test-env.js";

// Runs before every test file, so the app always talks to the test database
// and never sends a real email.
const url = testDatabaseUrl();
assertTestDatabase(url);

process.env.DATABASE_URL = url;
process.env.JWT_SECRET = "e2e-test-secret";
process.env.CRON_SECRET = "e2e-cron-secret";
process.env.SCHOOL_NAME = "Test School";
process.env.REMINDER_INTERVAL_DAYS = "7";
delete process.env.RESEND_API_KEY;
delete process.env.EMAIL_REDIRECT_TO;