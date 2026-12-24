export type FeeFrequency = "one_time" | "monthly" | "quarterly" | "annual";
export type PaymentMode = "cash" | "upi" | "bank_transfer" | "cheque" | "card";
export type FeePaymentStatus = "completed" | "void";
export type FeeDuesStatus = "paid" | "partial" | "unpaid" | "overdue" | "all";

export interface FeeHeadItem {
  head_id: string;
  name: string;
  amount: number;
  frequency: FeeFrequency;
  monthOffset?: number;
  priority?: number;
}

export interface FeeStructure {
  _id: string;
  session_id: string;
  name: string;
  class_ids: string[];
  classes?: { _id: string; class_name: string }[];
  fee_heads: FeeHeadItem[];
  totalAnnualAmount: number;
  createdAt: string;
}

export interface CreateFeeStructureInput {
  name: string;
  class_ids: string[];
  fee_heads: FeeHeadItem[];
}

export type UpdateFeeStructureInput = Partial<CreateFeeStructureInput>;

export interface CustomAllocation {
  head_id?: string;
  feeHeadName: string;
  amountAllocated: number;
  periodName?: string;
}

export interface CollectFeeInput {
  studentId: string;
  amount: number;
  paymentDate: string;
  paymentMode: PaymentMode;
  transactionRef?: string;
  remarks?: string;
  customAllocations?: CustomAllocation[];
}

export interface StudentConcessionInput {
  studentId: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  reason: string;
  exemptedHeadIds?: string[];
  customHeadAmounts?: { head_id: string; amount: number }[];
}

export interface VoidPaymentInput {
  reason: string;
}

export interface FeeInstallmentItem {
  head_id: string;
  name: string;
  periodName: string;
  dueDate: string;
  amount: number;
  allocatedPaid: number;
  remainingDue: number;
  status: "paid" | "partial" | "unpaid";
  isOverdue: boolean;
}

export interface StudentFeeSummary {
  grossTotal: number;
  discountAmount: number;
  netPayable: number;
  totalPaid: number;
  remainingDues: number;
  overdueDues: number;
  status: "paid" | "partial" | "unpaid" | "overdue";
  installments: FeeInstallmentItem[];
  nextDueDate: string | null;
}

export interface StudentFeePaymentRecord {
  _id: string;
  receiptNo: string;
  amountPaid: number;
  paymentDate: string;
  paymentMode: PaymentMode;
  transactionRef?: string;
  allocatedBreakdown: {
    feeHeadName: string;
    amountAllocated: number;
    periodName?: string;
  }[];
  collectedByName?: string;
  remarks?: string;
  status: FeePaymentStatus;
}

export interface StudentFeeDetails {
  student: {
    _id: string;
    name: string;
    fatherName: string;
    mobileNumber: number;
    serialNumber: number;
    rollnumber: string;
    class_id: string;
    class_name: string;
  };
  structureName: string;
  concession: {
    discountType: "percentage" | "fixed";
    discountValue: number;
    reason: string;
    exemptedHeadIds?: string[];
    customHeadAmounts?: { head_id: string; amount: number }[];
  } | null;
  summary: StudentFeeSummary;
  payments: StudentFeePaymentRecord[];
  feeHeads: {
    head_id: string;
    name: string;
    amount: number;
    frequency: string;
  }[];
}

export interface StudentFeeDuesItem {
  studentId: string;
  name: string;
  fatherName: string;
  mobileNumber: number;
  serialNumber: number;
  rollnumber: string;
  classId: string;
  className: string;
  totalFee: number;
  totalPaid: number;
  dueAmount: number;
  currentlyOverdue: number;
  status: "paid" | "partial" | "unpaid";
  lastPaymentDate?: string;
}

export interface ListFeeDuesResponse {
  students: StudentFeeDuesItem[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  metrics: {
    totalExpected: number;
    totalCollected: number;
    totalDue: number;
    totalOverdue: number;
    paidStudentsCount: number;
    partialStudentsCount: number;
    unpaidStudentsCount: number;
  };
}

export interface FeeTransactionItem {
  _id: string;
  receiptNo: string;
  studentId: string;
  studentName: string;
  rollnumber?: string;
  className: string;
  amountPaid: number;
  paymentDate: string;
  paymentMode: PaymentMode;
  transactionRef?: string;
  collectedByName: string;
  remarks?: string;
  status: FeePaymentStatus;
  voidReason?: string;
  allocatedBreakdown: {
    head_id?: string;
    feeHeadName: string;
    amountAllocated: number;
    periodName?: string;
  }[];
  createdAt: string;
}

export interface ListFeeTransactionsResponse {
  transactions: FeeTransactionItem[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  totalCollected: number;
}
