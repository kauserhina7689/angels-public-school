import { ClassType } from "@/types/school";
import { Document, Model, Schema, Types, model, models } from "mongoose";

export interface ClassDocument extends ClassType, Document {
  subjects: { name: string; evaluationType?: "number" | "grade"; isOptional?: boolean; _id?: Types.ObjectId }[];
  teacherIds: Types.ObjectId[];
}

const ClassSchema = new Schema<ClassDocument>(
  {
    class_name: { type: String, required: true },
    category: {
      type: String,
      enum: ["PrePrimary", "Standard"],
      default: "Standard",
    },
    session: {
      type: Schema.Types.ObjectId,
      ref: "Session",
      required: true,
    },
    teacherIds: [{ type: Schema.Types.ObjectId, ref: "User" }],
    subjects: [
      {
        name: String,
        evaluationType: {
          type: String,
          enum: ["number", "grade"],
          default: "number",
        },
        isOptional: {
          type: Boolean,
          default: false,
        },
      },
    ],
  },
  { timestamps: true }
);

ClassSchema.index({ session: 1, class_name: 1 }, { unique: true });
ClassSchema.index({ session: 1, teacherIds: 1 });
ClassSchema.index({ teacherIds: 1 });

export const ClassModel: Model<ClassDocument> =
  models?.Class || model<ClassDocument>("Class", ClassSchema);
