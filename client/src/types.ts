export type Role = 'ADMIN' | 'PRINCIPAL' | 'BURSAR' | 'PARENT'

export interface AuthUser {
  id: string
  email: string
  fullName: string
  role: Role
}

export interface LoginResponse {
  accessToken: string
  user: AuthUser
}

export type InvoiceStatus = 'UNPAID' | 'PARTIAL' | 'PAID'
export type PaymentStatus = 'PENDING' | 'VERIFIED' | 'REJECTED'
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'MPESA'
export type StudentStatus = 'ACTIVE' | 'INACTIVE'

// Money amounts arrive from the API as strings with two decimals, for example "19000.00".
export interface MoneyTotals {
  totalFees: string
  totalPaid: string
  balance: string
}

export interface ChildSummary extends MoneyTotals {
  id: string
  admissionNumber: string
  firstName: string
  lastName: string
  form: string
  stream: { name: string }
}

export interface PortalSummary {
  children: ChildSummary[]
  totals: MoneyTotals
}

export interface PaymentRow {
  id: string
  amount: string
  method: PaymentMethod
  reference: string | null
  status: PaymentStatus
  createdAt: string
  verifiedAt: string | null
  receipt: { receiptNumber: string; issuedAt: string } | null
}

export interface InvoiceRow {
  id: string
  totalAmount: string
  amountPaid: string
  balance: string
  status: InvoiceStatus
  dueDate: string
  term: { id: string; name: string; academicYear: { name: string } }
  payments: PaymentRow[]
}

export interface ChildAccount {
  student: {
    id: string
    admissionNumber: string
    firstName: string
    lastName: string
    form: string
    status: StudentStatus
    stream: { id: string; name: string }
  }
  invoices: InvoiceRow[]
  totals: MoneyTotals
}

export interface ReceiptView {
  receiptNumber: string
  issuedAt: string
  student: {
    admissionNumber: string
    name: string
    form: string
    stream: string
    guardian: string
  }
  term: string
  payment: {
    amount: string
    method: PaymentMethod
    reference: string | null
    receivedBy: string
    verifiedBy: string | null
    verifiedAt: string | null
  }
  account: { totalFees: string; paidToDate: string; balanceAfter: string }
}

export interface ReminderRow {
  id: string
  channel: string
  sentAt: string
  invoice: {
    id: string
    term: { name: string }
    student: { admissionNumber: string; firstName: string; lastName: string }
  }
}