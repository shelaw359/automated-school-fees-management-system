export type DueInvoice = {
  id: string;
  balance: string;
  dueDate: Date;
  term: string;
  student: {
    id: string;
    admissionNumber: string;
    name: string;
    form: string;
    stream: string;
  };
};

export type DueGroup = {
  parent: { id: string; fullName: string; email: string };
  invoices: DueInvoice[];
  total: string;
};