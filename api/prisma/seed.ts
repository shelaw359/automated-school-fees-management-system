import "dotenv/config";
import bcrypt from "bcryptjs";
import { assertSeedAllowed, sslOption } from "./seed-guard.js";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client.js";
import {
  Form,
  InvoiceStatus,
  PaymentMethod,
  PaymentStatus,
  Role,
  StudentStatus,
} from "../src/generated/prisma/enums.js";

assertSeedAllowed();
const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL!, ssl: sslOption() });
const prisma = new PrismaClient({ adapter });

// Development demo password. Override with SEED_PASSWORD in .env if you like.
const DEMO_PASSWORD = process.env.SEED_PASSWORD ?? "School@2026";

const STREAM_NAMES = ["East", "West", "North", "South"];

// Illustrative fee amounts in KSh, per form, for Term 3.
const FEE_ITEMS: Record<Form, { name: string; amount: number }[]> = {
  [Form.FORM_1]: [
    { name: "Tuition", amount: 20000 },
    { name: "Activities", amount: 3000 },
    { name: "Library and ICT", amount: 2500 },
    { name: "Examinations", amount: 2000 },
  ],
  [Form.FORM_2]: [
    { name: "Tuition", amount: 20000 },
    { name: "Activities", amount: 3000 },
    { name: "Library and ICT", amount: 2500 },
    { name: "Examinations", amount: 2500 },
  ],
  [Form.FORM_3]: [
    { name: "Tuition", amount: 20000 },
    { name: "Activities", amount: 3000 },
    { name: "Library and ICT", amount: 2500 },
    { name: "Examinations", amount: 3500 },
  ],
};

const STAFF = [
  { email: "admin@school.test", fullName: "System Administrator", role: Role.ADMIN, phone: "0700000001" },
  { email: "principal@school.test", fullName: "Mary Njeri", role: Role.PRINCIPAL, phone: "0700000002" },
  { email: "bursar@school.test", fullName: "John Mwangi", role: Role.BURSAR, phone: "0700000003" },
];

const PARENTS = [
  { email: "jane.kamau@school.test", fullName: "Jane Kamau", phone: "0700000011" },
  { email: "peter.otieno@school.test", fullName: "Peter Otieno", phone: "0700000012" },
  { email: "grace.wanjiru@school.test", fullName: "Grace Wanjiru", phone: "0700000013" },
];

const STUDENTS = [
  { admissionNumber: "2026/001", firstName: "Brian", lastName: "Kamau", form: Form.FORM_3, stream: "West", parent: "jane.kamau@school.test" },
  { admissionNumber: "2026/002", firstName: "Mary", lastName: "Kamau", form: Form.FORM_1, stream: "East", parent: "jane.kamau@school.test" },
  { admissionNumber: "2026/003", firstName: "Faith", lastName: "Otieno", form: Form.FORM_2, stream: "North", parent: "peter.otieno@school.test" },
  { admissionNumber: "2026/004", firstName: "Kevin", lastName: "Wanjiru", form: Form.FORM_3, stream: "South", parent: "grace.wanjiru@school.test" },
  { admissionNumber: "2026/005", firstName: "Amina", lastName: "Wanjiru", form: Form.FORM_1, stream: "West", parent: "grace.wanjiru@school.test" },
];

// Demo payments, keyed by student admission number.
const PAYMENTS = [
  { admissionNumber: "2026/001", amount: 10000, method: PaymentMethod.CASH, reference: "CASH-0001", status: PaymentStatus.VERIFIED, receiptNumber: "RCT-2026-000001" },
  { admissionNumber: "2026/004", amount: 29000, method: PaymentMethod.BANK_TRANSFER, reference: "BANK-0001", status: PaymentStatus.VERIFIED, receiptNumber: "RCT-2026-000002" },
  { admissionNumber: "2026/003", amount: 8000, method: PaymentMethod.MPESA, reference: "QWE123ABCD", status: PaymentStatus.PENDING, receiptNumber: null },
];

function sum(items: { amount: number }[]) {
  return items.reduce((total, item) => total + item.amount, 0);
}

async function main() {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);

  // Streams
  const streamIds = new Map<string, string>();
  for (const name of STREAM_NAMES) {
    const stream = await prisma.stream.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    streamIds.set(name, stream.id);
  }

  // Staff and parents (existing accounts are left untouched)
  const userIds = new Map<string, string>();
  for (const staff of STAFF) {
    const user = await prisma.user.upsert({
      where: { email: staff.email },
      update: {},
      create: { ...staff, passwordHash },
    });
    userIds.set(staff.email, user.id);
  }
  for (const parent of PARENTS) {
    const user = await prisma.user.upsert({
      where: { email: parent.email },
      update: {},
      create: { ...parent, role: Role.PARENT, passwordHash },
    });
    userIds.set(parent.email, user.id);
  }

  // Academic year and terms
  const year = await prisma.academicYear.upsert({
    where: { name: "2026" },
    update: {},
    create: {
      name: "2026",
      startDate: new Date("2026-01-05"),
      endDate: new Date("2026-11-20"),
      isCurrent: true,
    },
  });

  const termDefinitions = [
    { name: "Term 1", startDate: "2026-01-05", endDate: "2026-04-03", dueDate: "2026-01-31" },
    { name: "Term 2", startDate: "2026-05-04", endDate: "2026-08-07", dueDate: "2026-05-31" },
    { name: "Term 3", startDate: "2026-08-31", endDate: "2026-11-20", dueDate: "2026-09-30" },
  ];
  const terms = new Map<string, { id: string; dueDate: Date }>();
  for (const definition of termDefinitions) {
    const term = await prisma.term.upsert({
      where: { academicYearId_name: { academicYearId: year.id, name: definition.name } },
      update: {},
      create: {
        academicYearId: year.id,
        name: definition.name,
        startDate: new Date(definition.startDate),
        endDate: new Date(definition.endDate),
        dueDate: new Date(definition.dueDate),
      },
    });
    terms.set(definition.name, { id: term.id, dueDate: term.dueDate });
  }
  const term3 = terms.get("Term 3")!;

  // Fee structures for Term 3, one per form
  for (const form of Object.values(Form)) {
    await prisma.feeStructure.upsert({
      where: { form_termId: { form, termId: term3.id } },
      update: {},
      create: {
        form,
        termId: term3.id,
        items: {
          create: FEE_ITEMS[form].map((item) => ({
            name: item.name,
            amount: item.amount.toFixed(2),
          })),
        },
      },
    });
  }

  // Students and Term 3 invoices
  const bursarId = userIds.get("bursar@school.test")!;
  const invoiceIds = new Map<string, string>();
  for (const data of STUDENTS) {
    const student = await prisma.student.upsert({
      where: { admissionNumber: data.admissionNumber },
      update: {},
      create: {
        admissionNumber: data.admissionNumber,
        firstName: data.firstName,
        lastName: data.lastName,
        form: data.form,
        streamId: streamIds.get(data.stream)!,
        guardianId: userIds.get(data.parent)!,
        status: StudentStatus.ACTIVE,
      },
    });

    const total = sum(FEE_ITEMS[data.form]);
    const paid = PAYMENTS.filter(
      (payment) =>
        payment.admissionNumber === data.admissionNumber &&
        payment.status === PaymentStatus.VERIFIED,
    ).reduce((subtotal, payment) => subtotal + payment.amount, 0);
    const status =
      paid === 0
        ? InvoiceStatus.UNPAID
        : paid >= total
          ? InvoiceStatus.PAID
          : InvoiceStatus.PARTIAL;

    const invoice = await prisma.invoice.upsert({
      where: { studentId_termId: { studentId: student.id, termId: term3.id } },
      update: {},
      create: {
        studentId: student.id,
        termId: term3.id,
        totalAmount: total.toFixed(2),
        amountPaid: paid.toFixed(2),
        status,
        dueDate: term3.dueDate,
      },
    });
    invoiceIds.set(data.admissionNumber, invoice.id);
  }

  // Demo payments and receipts
  for (const data of PAYMENTS) {
    const verified = data.status === PaymentStatus.VERIFIED;
    const payment = await prisma.payment.upsert({
      where: { reference: data.reference },
      update: {},
      create: {
        invoiceId: invoiceIds.get(data.admissionNumber)!,
        amount: data.amount.toFixed(2),
        method: data.method,
        reference: data.reference,
        status: data.status,
        recordedById: bursarId,
        verifiedById: verified ? bursarId : null,
        verifiedAt: verified ? new Date() : null,
      },
    });
    if (verified && data.receiptNumber) {
      await prisma.receipt.upsert({
        where: { paymentId: payment.id },
        update: {},
        create: { receiptNumber: data.receiptNumber, paymentId: payment.id },
      });
    }
  }

  const counts = {
    users: await prisma.user.count(),
    streams: await prisma.stream.count(),
    terms: await prisma.term.count(),
    feeStructures: await prisma.feeStructure.count(),
    students: await prisma.student.count(),
    invoices: await prisma.invoice.count(),
    payments: await prisma.payment.count(),
    receipts: await prisma.receipt.count(),
  };
  console.log("Seed complete:", counts);
  console.log(`Demo accounts (password: ${DEMO_PASSWORD}):`);
  for (const account of [...STAFF, ...PARENTS]) {
    console.log(`  ${account.email}`);
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });