import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";
import { Role } from "../src/generated/prisma/enums.js";
import { sslOption } from "./seed-guard.js";

// For REAL use, in place of the demo seed. It creates only:
//   - one administrator account
//   - the streams listed in STREAMS
// Everything else (parents, students, fees, payments) is entered through the app.
//
//   ADMIN_EMAIL     required
//   ADMIN_PASSWORD  required: 8 to 72 characters, with a letter and a digit
//   ADMIN_NAME      optional, default "School Administrator"
//   STREAMS         optional, comma separated, default "East,West,North,South"

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const fullName = process.env.ADMIN_NAME?.trim() || "School Administrator";
const streams = (process.env.STREAMS ?? "East,West,North,South")
  .split(",")
  .map((name) => name.trim())
  .filter(Boolean);

if (!email || !password) {
  throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD first.");
}
if (!/^(?=.*[A-Za-z])(?=.*\d).{8,72}$/.test(password)) {
  throw new Error("ADMIN_PASSWORD must be 8 to 72 characters with at least one letter and one digit.");
}

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL!, ssl: sslOption() });
const prisma = new PrismaClient({ adapter });

async function main() {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log(`An account for ${email} already exists. Nothing changed.`);
  } else {
    await prisma.user.create({
      data: {
        email,
        fullName,
        role: Role.ADMIN,
        passwordHash: await bcrypt.hash(password!, 10),
      },
    });
    console.log(`Administrator created: ${email}`);
  }

  for (const name of streams) {
    await prisma.stream.upsert({ where: { name }, update: {}, create: { name } });
  }
  console.log(`Streams ready: ${streams.join(", ")}`);
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });