import { Document, Model, Schema, Types, model, models } from "mongoose";

export interface StudentFeeCustomizationDocument extends Document {
  student_id: Types.ObjectId;
  session_id: Types.ObjectId;
  discountType: "percentage" | "fixed";
  discountValue: number;
  reason: string;
  exemptedHeadIds?: string[];
  customHeadAmounts?: { head_id: string; amount: number }[];
  createdAt: Date;
  updatedAt: Date;
}

const StudentFeeCustomizationSchema = new Schema<StudentFeeCustomizationDocument>(
  {
    student_id: {
      type: Schema.Types.ObjectId,
      ref: "Student",
      required: true,
      index: true,
    },
    session_id: {
      type: Schema.Types.ObjectId,
      ref: "Session",
      required: true,
      index: true,
    },
    discountType: {
      type: String,
      enum: ["percentage", "fixed"],
      default: "percentage",
    },
    discountValue: {
      type: Number,
      required: true,
      min: 0,
    },
    reason: {
      type: String,
      required: true,
      trim: true,
    },
    exemptedHeadIds: [
      {
        type: String,
      },
    ],
    customHeadAmounts: [
      {
        head_id: { type: String, required: true },
        amount: { type: Number, required: true, min: 0 },
      },
    ],
  },
  { timestamps: true }
);

StudentFeeCustomizationSchema.index(
  { student_id: 1, session_id: 1 },
  { unique: true }
);

export const StudentFeeCustomizationModel: Model<StudentFeeCustomizationDocument> =
  models.StudentFeeCustomization ||
  model<StudentFeeCustomizationDocument>(
    "StudentFeeCustomization",
    StudentFeeCustomizationSchema
  );
