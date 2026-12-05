import { z } from "zod";

export const feeHeadItemSchema = z.object({
  head_id: z.string().min(1, "Fee head ID is required"),
  name: z.string().min(1, "Fee head name is required"),
  amount: z.coerce.number().min(0, "Amount must be positive"),
  frequency: z.enum(["one_time", "monthly", "quarterly", "annual"]),
  monthOffset: z.coerce.number().min(1).max(12).optional(),
  priority: z.coerce.number().optional(),
});

export const createFeeStructureSchema = z.object({
  name: z.string().min(2, "Structure name is required"),
  class_ids: z.array(z.string()).min(1, "Select at least one class"),
  fee_heads: z.array(feeHeadItemSchema).min(1, "Add at least one fee head"),
});

export const updateFeeStructureSchema = createFeeStructureSchema.partial();

export const collectFeeSchema = z.object({
  studentId: z.string().min(1, "Student is required"),
  amount: z.coerce.number().min(1, "Amount must be at least ₹1"),
  paymentDate: z.string().min(1, "Payment date is required"),
  paymentMode: z.enum(["cash", "upi", "bank_transfer", "cheque", "card"]),
  transactionRef: z.string().optional(),
  remarks: z.string().optional(),
  customAllocations: z
    .array(
      z.object({
        head_id: z.string().optional(),
        feeHeadName: z.string(),
        amountAllocated: z.coerce.number().min(0),
        periodName: z.string().optional(),
      })
    )
    .optional(),
});

export const setStudentConcessionSchema = z.object({
  studentId: z.string().min(1, "Student is required"),
  discountType: z.enum(["percentage", "fixed"]),
  discountValue: z.coerce.number().min(0, "Discount value must be positive"),
  reason: z.string().min(2, "Reason is required"),
  exemptedHeadIds: z.array(z.string()).optional(),
  customHeadAmounts: z
    .array(
      z.object({
        head_id: z.string().min(1, "Head ID is required"),
        amount: z.coerce.number().min(0, "Amount must be positive"),
      })
    )
    .optional(),
});

export const voidPaymentSchema = z.object({
  reason: z.string().min(3, "Reason for cancellation is required"),
});

export type CreateFeeStructureInput = z.infer<typeof createFeeStructureSchema>;
export type UpdateFeeStructureInput = z.infer<typeof updateFeeStructureSchema>;
export type CollectFeeInput = z.infer<typeof collectFeeSchema>;
export type SetStudentConcessionInput = z.infer<typeof setStudentConcessionSchema>;
export type VoidPaymentInput = z.infer<typeof voidPaymentSchema>;
