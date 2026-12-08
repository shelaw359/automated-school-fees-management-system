import { ValidationPipe } from "@nestjs/common";
import type { INestApplication } from "@nestjs/common";
import { Test as NestTest } from "@nestjs/testing";
import bcrypt from "bcryptjs";
import request from "supertest";
import type { Test } from "supertest";
import { AppModule } from "../../src/app.module.js";
import { Form, Role, StudentStatus } from "../../src/generated/prisma/enums.js";
import { PrismaService } from "../../src/prisma/prisma.service.js";

export const PASSWORD = "Passw0rd!";

/** Fees per student in the seeded fee structures, as the API reports them. */
export const FEES = { FORM_1: "25000.00", FORM_3: "30000.00" };

export async function createApp() {
  const moduleRef = await NestTest.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  await app.init();
  return { app, prisma: app.get(PrismaService) };
}

const TABLES = [
  "AuditLog",
  "ReminderLog",
  "Receipt",
  "Payment",
  "Invoice",
  "FeeItem",
  "FeeStructure",
  "Student",
  "Term",
  "AcademicYear",
  "Stream",
  "User",
];

export async function resetDatabase(prisma: PrismaService) {
  const list = TABLES.map((table) => `"${table}"`).join(", ");
  await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${list} RESTART IDENTITY CASCADE`);
}

interface SeedOptions {
  feeStructures?: boolean;
}

/**
 * A small school: three staff, two parents, four students (one inactive) and one
 * term whose fees were due in 2020, so every invoice is overdue.
 */
export async function seedWorld(prisma: PrismaService, options: SeedOptions = {}) {
  const { feeStructures = true } = options;
  const passwordHash = await bcrypt.hash(PASSWORD, 4);

  const makeUser = (email: string, fullName: string, role: Role, phone?: string) =>
    prisma.user.create({ data: { email, fullName, role, passwordHash, phone } });

  const admin = await makeUser("admin@test.local", "Test Admin", Role.ADMIN);
  const principal = await makeUser("principal@test.local", "Test Principal", Role.PRINCIPAL);
  const bursar = await makeUser("bursar@test.local", "Test Bursar", Role.BURSAR);
  const jane = await makeUser("jane@test.local", "Jane Kamau", Role.PARENT, "0700000011");
  const peter = await makeUser("peter@test.local", "Peter Otieno", Role.PARENT, "0700000012");

  const east = await prisma.stream.create({ data: { name: "East" } });
  const west = await prisma.stream.create({ data: { name: "West" } });

  const year = await prisma.academicYear.create({
    data: {
      name: "2020",
      startDate: new Date("2020-01-06"),
      endDate: new Date("2020-11-20"),
      terms: {
        create: {
          name: "Term 1",
          startDate: new Date("2020-01-06"),
          endDate: new Date("2020-04-03"),
          dueDate: new Date("2020-03-31"),
        },
      },
    },
    include: { terms: true },
  });
  const term = year.terms[0];

  const makeStudent = (
    admissionNumber: string,
    firstName: string,
    lastName: string,
    form: Form,
    streamId: string,
    guardianId: string,
    status: StudentStatus = StudentStatus.ACTIVE,
  ) =>
    prisma.student.create({
      data: { admissionNumber, firstName, lastName, form, streamId, guardianId, status },
    });

  const brian = await makeStudent("2026/001", "Brian", "Kamau", Form.FORM_3, west.id, jane.id);
  const mary = await makeStudent("2026/002", "Mary", "Kamau", Form.FORM_1, east.id, jane.id);
  const faith = await makeStudent("2026/003", "Faith", "Otieno", Form.FORM_1, west.id, peter.id);
  const retired = await makeStudent(
    "2026/004",
    "Old",
    "Student",
    Form.FORM_1,
    east.id,
    peter.id,
    StudentStatus.INACTIVE,
  );

  if (feeStructures) {
    await prisma.feeStructure.create({
      data: {
        form: Form.FORM_1,
        termId: term.id,
        items: {
          create: [
            { name: "Tuition", amount: "20000.00" },
            { name: "Activities", amount: "5000.00" },
          ],
        },
      },
    });
    await prisma.feeStructure.create({
      data: {
        form: Form.FORM_3,
        termId: term.id,
        items: { create: [{ name: "Tuition", amount: "30000.00" }] },
      },
    });
  }

  return { admin, principal, bursar, jane, peter, east, west, term, brian, mary, faith, retired };
}

/** Sends requests to the app, signed in with a token (or not signed in at all). */
export function client(app: INestApplication, token?: string) {
  const authorise = (req: Test): Test =>
    token ? req.set("Authorization", `Bearer ${token}`) : req;
  const server = () => request(app.getHttpServer());
  return {
    get: (path: string) => authorise(server().get(path)),
    post: (path: string) => authorise(server().post(path)),
    put: (path: string) => authorise(server().put(path)),
    patch: (path: string) => authorise(server().patch(path)),
  };
}

export function login(app: INestApplication, email: string, password: string = PASSWORD) {
  return request(app.getHttpServer()).post("/auth/login").send({ email, password });
}

export async function startWorld(options: SeedOptions = {}) {
  const { app, prisma } = await createApp();
  await resetDatabase(prisma);
  const world = await seedWorld(prisma, options);

  const tokenFor = async (email: string): Promise<string> => {
    const res = await login(app, email).expect(200);
    return res.body.accessToken as string;
  };
  const tokens = {
    admin: await tokenFor(world.admin.email),
    principal: await tokenFor(world.principal.email),
    bursar: await tokenFor(world.bursar.email),
    jane: await tokenFor(world.jane.email),
    peter: await tokenFor(world.peter.email),
  };
  const as = {
    admin: client(app, tokens.admin),
    principal: client(app, tokens.principal),
    bursar: client(app, tokens.bursar),
    jane: client(app, tokens.jane),
    peter: client(app, tokens.peter),
    nobody: client(app),
  };

  return { app, prisma, world, tokens, as, withToken: (token: string) => client(app, token) };
}

export type TestContext = Awaited<ReturnType<typeof startWorld>>;

/** The year as it is in Kenya, which is what receipt numbers use. */
export function kenyaYear(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Nairobi", year: "numeric" }).format(date);
}

export function receiptNumber(sequence: number): string {
  return `RCT-${kenyaYear()}-${String(sequence).padStart(6, "0")}`;
}

// ---------- shortcuts for common steps ----------

export async function generateInvoices(ctx: TestContext) {
  await ctx.as.bursar
    .post("/invoices/generate")
    .send({ termId: ctx.world.term.id })
    .expect(201);
}

export async function invoiceIdFor(ctx: TestContext, firstName: string): Promise<string> {
  const res = await ctx.as.bursar.get(`/invoices?search=${firstName}`).expect(200);
  return res.body.data[0].id as string;
}

export async function recordPayment(
  ctx: TestContext,
  invoiceId: string,
  amount: number,
  method: "CASH" | "MPESA" | "BANK_TRANSFER" = "CASH",
  reference?: string,
) {
  const res = await ctx.as.bursar
    .post("/payments")
    .send({ invoiceId, amount, method, reference })
    .expect(201);
  return res.body as { id: string };
}

export async function verifyPayment(ctx: TestContext, paymentId: string): Promise<string> {
  const res = await ctx.as.bursar.post(`/payments/${paymentId}/verify`).expect(200);
  return res.body.receipt.receiptNumber as string;
}

/** Records a payment and verifies it. Returns the receipt number. */
export async function recordAndVerify(
  ctx: TestContext,
  invoiceId: string,
  amount: number,
  reference?: string,
): Promise<string> {
  const payment = await recordPayment(ctx, invoiceId, amount, "CASH", reference);
  return verifyPayment(ctx, payment.id);
}