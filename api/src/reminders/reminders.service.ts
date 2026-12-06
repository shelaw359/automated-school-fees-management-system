import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHash, timingSafeEqual } from "node:crypto";
import { AuditService } from "../audit/audit.service.js";
import type { AuthUser } from "../auth/auth.types.js";
import { kenyaDate } from "../common/format.js";
import { addMoney, fmt, subtractMoney, toCents } from "../common/money.js";
import {
  InvoiceStatus,
  ReminderStatus,
  StudentStatus,
} from "../generated/prisma/enums.js";
import { PrismaService } from "../prisma/prisma.service.js";
import { ListRemindersDto } from "./dto/list-reminders.dto.js";
import { EmailService } from "./email.service.js";
import { buildReminderMessage } from "./reminder-message.js";
import type { DueGroup } from "./reminders.types.js";

const DAY_MS = 24 * 60 * 60 * 1000;

const reminderSelect = {
  id: true,
  channel: true,
  status: true,
  error: true,
  sentAt: true,
  invoice: {
    select: {
      id: true,
      term: { select: { name: true } },
      student: {
        select: {
          admissionNumber: true,
          firstName: true,
          lastName: true,
          form: true,
          guardian: { select: { fullName: true, email: true } },
        },
      },
    },
  },
} as const;

@Injectable()
export class RemindersService {
  // Stops two runs (for example the button and the schedule) overlapping.
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly email: EmailService,
    private readonly config: ConfigService,
  ) {}

  private get intervalDays(): number {
    const value = Number(
      this.config.get<string>("REMINDER_INTERVAL_DAYS") ?? 7,
    );
    return Number.isInteger(value) && value >= 1 ? value : 7;
  }

  // ---------- who is due ----------

  /**
   * Overdue, unpaid invoices of active students, grouped by parent, leaving out
   * any invoice already reminded within the reminder interval.
   */
  async findDue(now: Date): Promise<DueGroup[]> {
    // An invoice is overdue from the day after its due date, in Kenya time.
    const dueBefore = new Date(`${kenyaDate(now)}T00:00:00.000Z`);
    const since = new Date(now.getTime() - this.intervalDays * DAY_MS);

    const invoices = await this.prisma.invoice.findMany({
      where: {
        status: { in: [InvoiceStatus.UNPAID, InvoiceStatus.PARTIAL] },
        dueDate: { lt: dueBefore },
        student: {
          status: StudentStatus.ACTIVE,
          guardian: { isActive: true },
        },
        reminders: {
          none: { status: ReminderStatus.SENT, sentAt: { gte: since } },
        },
      },
      select: {
        id: true,
        totalAmount: true,
        amountPaid: true,
        dueDate: true,
        term: {
          select: { name: true, academicYear: { select: { name: true } } },
        },
        student: {
          select: {
            id: true,
            admissionNumber: true,
            firstName: true,
            lastName: true,
            form: true,
            stream: { select: { name: true } },
            guardian: { select: { id: true, fullName: true, email: true } },
          },
        },
      },
      orderBy: [{ dueDate: "asc" }],
    });

    const groups = new Map<string, DueGroup>();
    for (const invoice of invoices) {
      const balance = subtractMoney(
        fmt(invoice.totalAmount),
        fmt(invoice.amountPaid),
      );
      if (toCents(balance) <= 0) {
        continue;
      }

      const guardian = invoice.student.guardian;
      let group = groups.get(guardian.id);
      if (!group) {
        group = {
          parent: {
            id: guardian.id,
            fullName: guardian.fullName,
            email: guardian.email,
          },
          invoices: [],
          total: "0.00",
        };
        groups.set(guardian.id, group);
      }
      group.invoices.push({
        id: invoice.id,
        balance,
        dueDate: invoice.dueDate,
        term: `${invoice.term.name} ${invoice.term.academicYear.name}`,
        student: {
          id: invoice.student.id,
          admissionNumber: invoice.student.admissionNumber,
          name: `${invoice.student.firstName} ${invoice.student.lastName}`,
          form: invoice.student.form,
          stream: invoice.student.stream.name,
        },
      });
    }

    const result = [...groups.values()];
    for (const group of result) {
      group.invoices.sort((a, b) =>
        a.student.name.localeCompare(b.student.name),
      );
      group.total = addMoney(group.invoices.map((invoice) => invoice.balance));
    }
    result.sort((a, b) => a.parent.fullName.localeCompare(b.parent.fullName));
    return result;
  }

  /** Shows who would be reminded right now, without sending anything. */
  async preview() {
    const now = new Date();
    const groups = await this.findDue(now);
    return {
      today: kenyaDate(now),
      intervalDays: this.intervalDays,
      mode: this.email.mode,
      totalParents: groups.length,
      totalInvoices: groups.reduce(
        (count, group) => count + group.invoices.length,
        0,
      ),
      totalOutstanding: addMoney(groups.map((group) => group.total)),
      parents: groups,
    };
  }

  // ---------- sending ----------

  async run(trigger: "MANUAL" | "SCHEDULED", actor?: AuthUser) {
    if (this.running) {
      throw new ConflictException("A reminder run is already in progress");
    }
    this.running = true;

    try {
      const groups = await this.findDue(new Date());
      const schoolName =
        this.config.get<string>("SCHOOL_NAME") ?? "the school";

      let parentsReminded = 0;
      let remindersSent = 0;
      let failed = 0;
      const outcomes: {
        fullName: string;
        email: string;
        invoices: number;
        total: string;
        result: "SENT" | "FAILED";
      }[] = [];

      for (const group of groups) {
        const { subject, text } = buildReminderMessage(group, schoolName);
        try {
          const channel = await this.email.send({
            to: group.parent.email,
            subject,
            text,
          });
          await this.prisma.reminderLog.createMany({
            data: group.invoices.map((invoice) => ({
              invoiceId: invoice.id,
              channel,
              status: ReminderStatus.SENT,
            })),
          });
          parentsReminded += 1;
          remindersSent += group.invoices.length;
          outcomes.push({
            fullName: group.parent.fullName,
            email: group.parent.email,
            invoices: group.invoices.length,
            total: group.total,
            result: "SENT",
          });
        } catch (error) {
          const message =
            error instanceof Error ? error.message : "Unknown error";
          await this.prisma.reminderLog.createMany({
            data: group.invoices.map((invoice) => ({
              invoiceId: invoice.id,
              channel: this.email.mode === "email" ? "EMAIL" : "CONSOLE",
              status: ReminderStatus.FAILED,
              error: message.slice(0, 300),
            })),
          });
          failed += group.invoices.length;
          outcomes.push({
            fullName: group.parent.fullName,
            email: group.parent.email,
            invoices: group.invoices.length,
            total: group.total,
            result: "FAILED",
          });
        }
      }

      await this.audit.record({
        userId: actor?.id ?? null,
        action: "REMINDERS_RUN",
        entity: "Reminder",
        details: { trigger, parentsReminded, remindersSent, failed },
      });

      return {
        trigger,
        mode: this.email.mode,
        parentsReminded,
        remindersSent,
        failed,
        parents: outcomes,
      };
    } finally {
      this.running = false;
    }
  }

  // ---------- the scheduler key ----------

  /** Checks the secret sent by the GitHub schedule. */
  verifyCronSecret(provided: string | undefined) {
    const expected = this.config.get<string>("CRON_SECRET");
    if (!expected) {
      // Not configured: behave as if this address does not exist.
      throw new NotFoundException();
    }
    const a = createHash("sha256")
      .update(provided ?? "")
      .digest();
    const b = createHash("sha256").update(expected).digest();
    if (!timingSafeEqual(a, b)) {
      throw new UnauthorizedException("Invalid or missing scheduler key");
    }
  }

  // ---------- history ----------

  async list(query: ListRemindersDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 50;
    const where = {
      ...(query.invoiceId ? { invoiceId: query.invoiceId } : {}),
      ...(query.status ? { status: query.status } : {}),
    };

    const [data, total] = await this.prisma.$transaction([
      this.prisma.reminderLog.findMany({
        where,
        select: reminderSelect,
        orderBy: { sentAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.reminderLog.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  /** A parent sees only delivered reminders about their own children. */
  listForParent(parentId: string) {
    return this.prisma.reminderLog.findMany({
      where: {
        status: ReminderStatus.SENT,
        invoice: { student: { guardianId: parentId } },
      },
      select: {
        id: true,
        channel: true,
        sentAt: true,
        invoice: {
          select: {
            id: true,
            term: { select: { name: true } },
            student: {
              select: { admissionNumber: true, firstName: true, lastName: true },
            },
          },
        },
      },
      orderBy: { sentAt: "desc" },
      take: 50,
    });
  }
}