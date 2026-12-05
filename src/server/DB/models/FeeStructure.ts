import { Document, Model, Schema, Types, model, models } from "mongoose";

export interface FeeHeadItem {
  head_id: string;
  name: string;
  amount: number;
  frequency: "one_time" | "monthly" | "quarterly" | "annual";
  monthOffset?: number; // 1 to 12 (relative to session start month)
  priority?: number; // lower number = allocated first
}

export interface FeeStructureDocument extends Document {
  name: string;
  session_id: Types.ObjectId;
  class_ids: Types.ObjectId[];
  fee_heads: FeeHeadItem[];
  totalAnnualAmount: number;
  createdAt: Date;
  updatedAt: Date;
}

const FeeHeadSchema = new Schema<FeeHeadItem>(
  {
    head_id: { type: String, required: true },
    name: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    frequency: {
      type: String,
      enum: ["one_time", "monthly", "quarterly", "annual"],
      default: "monthly",
    },
    monthOffset: { type: Number, min: 1, max: 12 },
    priority: { type: Number, default: 10 },
  },
  { _id: false }
);

const FeeStructureSchema = new Schema<FeeStructureDocument>(
  {
    name: { type: String, required: true, trim: true },
    session_id: {
      type: Schema.Types.ObjectId,
      ref: "Session",
      required: true,
      index: true,
    },
    class_ids: [
      {
        type: Schema.Types.ObjectId,
        ref: "Class",
      },
    ],
    fee_heads: [FeeHeadSchema],
    totalAnnualAmount: { type: Number, required: true, min: 0 },
  },
  { timestamps: true }
);

FeeStructureSchema.index({ session_id: 1, class_ids: 1 });

export const FeeStructureModel: Model<FeeStructureDocument> =
  models.FeeStructure ||
  model<FeeStructureDocument>("FeeStructure", FeeStructureSchema);
