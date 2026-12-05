import { FeeHeadItem } from "@/server/DB/models/FeeStructure";
import { FeeAllocatedItem } from "@/server/DB/models/FeePayment";
import { addMonths, startOfMonth, setDate, format } from "date-fns";

export interface FeeInstallment {
  head_id: string;
  name: string;
  periodName: string;
  dueDate: Date;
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
  installments: FeeInstallment[];
  nextDueDate: Date | null;
}

export interface DiscountOptions {
  discountType: "percentage" | "fixed";
  discountValue: number;
  exemptedHeadIds?: string[];
  customHeadAmounts?: { head_id: string; amount: number }[];
}

/**
 * Expands a FeeStructure's fee heads into an ordered list of dated installments across the session timeline.
 */
export function generateInstallmentSchedule(
  sessionStartDate: Date,
  feeHeads: FeeHeadItem[],
  discount?: DiscountOptions | null
): FeeInstallment[] {
  const installments: FeeInstallment[] = [];
  const baseMonth = startOfMonth(new Date(sessionStartDate));

  const exemptedSet = new Set(discount?.exemptedHeadIds || []);
  const customAmountsMap = new Map(
    discount?.customHeadAmounts?.map(c => [c.head_id, c.amount]) || []
  );

  const totalGross = feeHeads.reduce((sum, h) => {
    let effectiveAmount = h.amount;
    const headIdStr = h.head_id.toString();
    
    if (exemptedSet.has(headIdStr)) {
      effectiveAmount = 0;
    } else if (customAmountsMap.has(headIdStr)) {
      effectiveAmount = customAmountsMap.get(headIdStr)!;
    }

    if (h.frequency === "monthly") return sum + effectiveAmount * 12;
    if (h.frequency === "quarterly") return sum + effectiveAmount * 4;
    return sum + effectiveAmount;
  }, 0);

  // Calculate proportional discount factor per head if percentage or fixed
  const discountFactor =
    discount?.discountType === "percentage"
      ? Math.max(0, Math.min(1, discount.discountValue / 100))
      : totalGross > 0 && discount?.discountType === "fixed"
      ? Math.max(0, Math.min(1, discount.discountValue / totalGross))
      : 0;

  for (const head of feeHeads) {
    const headIdStr = head.head_id.toString();
    let nominalAmount = head.amount;
    
    if (exemptedSet.has(headIdStr)) {
      nominalAmount = 0;
    } else if (customAmountsMap.has(headIdStr)) {
      nominalAmount = customAmountsMap.get(headIdStr)!;
    }

    const discountedAmount = Math.round(nominalAmount * (1 - discountFactor));

    if (head.frequency === "monthly") {
      for (let m = 0; m < 12; m++) {
        const monthDate = addMonths(baseMonth, m);
        const dueDate = setDate(monthDate, 10); // 10th of every month

        installments.push({
          head_id: head.head_id,
          name: head.name,
          periodName: format(monthDate, "MMMM yyyy"),
          dueDate,
          amount: discountedAmount,
          allocatedPaid: 0,
          remainingDue: discountedAmount,
          status: "unpaid",
          isOverdue: false,
        });
      }
    } else if (head.frequency === "quarterly") {
      for (let q = 0; q < 4; q++) {
        const quarterMonth = addMonths(baseMonth, q * 3);
        const dueDate = setDate(quarterMonth, 10);

        installments.push({
          head_id: head.head_id,
          name: head.name,
          periodName: `Quarter ${q + 1} (${format(quarterMonth, "MMM yyyy")})`,
          dueDate,
          amount: discountedAmount,
          allocatedPaid: 0,
          remainingDue: discountedAmount,
          status: "unpaid",
          isOverdue: false,
        });
      }
    } else {
      // One-time or Annual
      const offset = (head.monthOffset || 1) - 1;
      const targetMonth = addMonths(baseMonth, offset);
      const dueDate = setDate(targetMonth, 15);

      installments.push({
        head_id: head.head_id,
        name: head.name,
        periodName: head.frequency === "one_time" ? "Admission / Term Start" : "Annual Fee",
        dueDate,
        amount: discountedAmount,
        allocatedPaid: 0,
        remainingDue: discountedAmount,
        status: "unpaid",
        isOverdue: false,
      });
    }
  }

  // Sort installments chronologically by dueDate
  return installments.sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
}

/**
 * Calculates student's complete ledger by applying past payments sequentially.
 */
export function evaluateStudentFeeAccount(
  sessionStartDate: Date,
  feeHeads: FeeHeadItem[],
  completedPayments: { amountPaid: number; paymentDate: Date }[],
  discount?: DiscountOptions | null,
  asOfDate: Date = new Date()
): StudentFeeSummary {
  const installments = generateInstallmentSchedule(sessionStartDate, feeHeads, discount);

  const grossTotal = feeHeads.reduce((sum, h) => {
    let effectiveAmount = h.amount;
    const headIdStr = h.head_id.toString();
    const exemptedSet = new Set(discount?.exemptedHeadIds || []);
    const customAmountsMap = new Map(
      discount?.customHeadAmounts?.map(c => [c.head_id, c.amount]) || []
    );
    
    if (exemptedSet.has(headIdStr)) {
      effectiveAmount = 0;
    } else if (customAmountsMap.has(headIdStr)) {
      effectiveAmount = customAmountsMap.get(headIdStr)!;
    }

    if (h.frequency === "monthly") return sum + effectiveAmount * 12;
    if (h.frequency === "quarterly") return sum + effectiveAmount * 4;
    return sum + effectiveAmount;
  }, 0);

  const netPayable = installments.reduce((sum, inst) => sum + inst.amount, 0);
  const discountAmount = Math.max(0, grossTotal - netPayable);

  let totalPaid = 0;
  for (const p of completedPayments) {
    totalPaid += p.amountPaid;
  }

  // Allocate totalPaid chronologically across installments (FIFO)
  let fundsToAllocate = totalPaid;

  for (const inst of installments) {
    if (fundsToAllocate <= 0) {
      inst.allocatedPaid = 0;
      inst.remainingDue = inst.amount;
      inst.status = "unpaid";
    } else if (fundsToAllocate >= inst.amount) {
      inst.allocatedPaid = inst.amount;
      inst.remainingDue = 0;
      inst.status = "paid";
      fundsToAllocate -= inst.amount;
    } else {
      inst.allocatedPaid = fundsToAllocate;
      inst.remainingDue = inst.amount - fundsToAllocate;
      inst.status = "partial";
      fundsToAllocate = 0;
    }

    // Check overdue against asOfDate
    inst.isOverdue = inst.remainingDue > 0 && inst.dueDate.getTime() < asOfDate.getTime();
  }

  const remainingDues = Math.max(0, netPayable - totalPaid);
  const overdueDues = installments
    .filter((inst) => inst.isOverdue)
    .reduce((sum, inst) => sum + inst.remainingDue, 0);

  let status: StudentFeeSummary["status"] = "unpaid";
  if (remainingDues <= 0) {
    status = "paid";
  } else if (overdueDues > 0) {
    status = "overdue";
  } else if (totalPaid > 0) {
    status = "partial";
  }

  const nextUnpaid = installments.find((inst) => inst.remainingDue > 0);
  const nextDueDate = nextUnpaid ? nextUnpaid.dueDate : null;

  return {
    grossTotal,
    discountAmount,
    netPayable,
    totalPaid,
    remainingDues,
    overdueDues,
    status,
    installments,
    nextDueDate,
  };
}

/**
 * Computes the proposed itemized allocation breakdown for a NEW partial/full payment.
 */
export function calculateNewPaymentAllocation(
  currentSummary: StudentFeeSummary,
  newPaymentAmount: number
): FeeAllocatedItem[] {
  const breakdown: FeeAllocatedItem[] = [];
  let remainingPayment = newPaymentAmount;

  for (const inst of currentSummary.installments) {
    if (remainingPayment <= 0) break;
    if (inst.remainingDue <= 0) continue; // already cleared by previous payments

    const alloc = Math.min(remainingPayment, inst.remainingDue);
    const willBeSettled = alloc === inst.remainingDue;

    breakdown.push({
      head_id: inst.head_id,
      feeHeadName: `${inst.name} (${inst.periodName})`,
      amountAllocated: alloc,
      periodName: inst.periodName,
      isFullySettled: willBeSettled,
    });

    remainingPayment -= alloc;
  }

  // If there's surplus payment beyond all dues, record as Advance Deposit
  if (remainingPayment > 0) {
    breakdown.push({
      feeHeadName: "Advance Fee Deposit",
      amountAllocated: remainingPayment,
      periodName: "Advance Credit",
      isFullySettled: true,
    });
  }

  return breakdown;
}
