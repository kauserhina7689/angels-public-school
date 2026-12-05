import { Document, Model, Schema, Types, model, models } from "mongoose";

export interface FeeAllocatedItem {
  head_id?: string;
  feeHeadName: string;
  amountAllocated: number;
  periodName?: string; // e.g. "April 2025", "Term 1"
  isFullySettled?: boolean;
}

export interface FeePaymentDocument extends Document {
  receiptNo: string;
  student_id: Types.ObjectId;
  class_id: Types.ObjectId;
  session_id: Types.ObjectId;
  amountPaid: number;
  paymentDate: Date;
  paymentMode: "cash" | "upi" | "bank_transfer" | "cheque" | "card";
  transactionRef?: string;
  allocatedBreakdown: FeeAllocatedItem[];
  collectedBy: Types.ObjectId;
  remarks?: string;
  status: "completed" | "void";
  voidReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const FeeAllocatedItemSchema = new Schema<FeeAllocatedItem>(
  {
    head_id: { type: String },
    feeHeadName: { type: String, required: true },
    amountAllocated: { type: Number, required: true, min: 0 },
    periodName: { type: String },
    isFullySettled: { type: Boolean, default: false },
  },
  { _id: false }
);

const FeePaymentSchema = new Schema<FeePaymentDocument>(
  {
    receiptNo: { type: String, required: true, unique: true, index: true },
    student_id: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    class_id: {
      type: Schema.Types.ObjectId,
      ref: "Class",
      required: true,
      index: true,
    },
    session_id: {
      type: Schema.Types.ObjectId,
      ref: "Session",
      required: true,
      index: true,
    },
    amountPaid: { type: Number, required: true, min: 0 },
    paymentDate: { type: Date, required: true, index: true },
    paymentMode: {
      type: String,
      enum: ["cash", "upi", "bank_transfer", "cheque", "card"],
      required: true,
    },
    transactionRef: { type: String, trim: true },
    allocatedBreakdown: [FeeAllocatedItemSchema],
    collectedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    remarks: { type: String, trim: true },
    status: {
      type: String,
      enum: ["completed", "void"],
      default: "completed",
    },
    voidReason: { type: String, trim: true },
  },
  { timestamps: true }
);

FeePaymentSchema.index({ session_id: 1, student_id: 1, paymentDate: 1 });
FeePaymentSchema.index({ session_id: 1, class_id: 1 });
FeePaymentSchema.index({ paymentDate: -1 });

export const FeePaymentModel: Model<FeePaymentDocument> =
  models.FeePayment ||
  model<FeePaymentDocument>("FeePayment", FeePaymentSchema);
