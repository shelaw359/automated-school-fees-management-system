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

export type FormLevel = 'FORM_1' | 'FORM_2' | 'FORM_3'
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

export interface Page<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
}

export interface Stream {
  id: string
  name: string
}

// ---------- parent portal ----------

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

// ---------- staff ----------

export interface ParentListItem {
  id: string
  email: string
  fullName: string
  phone: string | null
  isActive: boolean
  createdAt: string
  _count: { children: number }
}

export interface ParentChild {
  id: string
  admissionNumber: string
  firstName: string
  lastName: string
  form: FormLevel
  status: StudentStatus
  stream: { id: string; name: string }
}

export interface ParentDetail {
  id: string
  email: string
  fullName: string
  phone: string | null
  isActive: boolean
  createdAt: string
  children: ParentChild[]
}

export interface StaffStudent {
  id: string
  admissionNumber: string
  firstName: string
  lastName: string
  form: FormLevel
  status: StudentStatus
  createdAt: string
  updatedAt: string
  stream: { id: string; name: string }
  guardian: { id: string; fullName: string; email: string; phone: string | null }
}

export interface Term {
  id: string
  academicYearId: string
  name: string
  startDate: string
  endDate: string
  dueDate: string
}

export interface AcademicYear {
  id: string
  name: string
  startDate: string
  endDate: string
  isCurrent: boolean
  terms: Term[]
}

export interface FeeItem {
  id: string
  name: string
  amount: string
}

export interface FeeStructure {
  id: string
  form: FormLevel
  term: { id: string; name: string; academicYear: { name: string } }
  items: FeeItem[]
  total: string
}

export interface GenerateInvoicesResult {
  term: string
  created: number
  skipped: number
  formsWithoutFeeStructure: FormLevel[]
}