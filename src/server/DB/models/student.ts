import { studentType } from "@/types/school";
import { Document, Model, Schema, Types, model, models } from "mongoose";

export interface StudentDocument extends studentType, Document {
  password: string;
  academicStatus?: "active" | "passed_out" | "left_school";
  exitDetails?: {
    reason?: string;
    date?: Date;
    fromSessionId?: Types.ObjectId;
    fromClassId?: Types.ObjectId;
  };
}

const StudentSchema = new Schema<StudentDocument>(
  {
    name: { type: String, required: true },
    fatherName: { type: String, required: true },
    motherName: { type: String, required: true },
    address: { type: String, required: true },
    mobileNumber: { type: Number, required: true },
    adhaarNumber: { type: Number, required: true, unique: true },
    serialNumber: { type: Number, required: true, unique: true },
    academicStatus: {
      type: String,
      enum: ["active", "passed_out", "left_school"],
      default: "active",
    },
    exitDetails: {
      reason: { type: String },
      date: { type: Date },
      fromSessionId: { type: Schema.Types.ObjectId, ref: "Session" },
      fromClassId: { type: Schema.Types.ObjectId, ref: "Class" },
    },
    password: { type: String, required: true },
    bloodGroup: {
      type: String,
      enum: ["A+", "A−", "B+", "B−", "AB+", "AB−", "O+", "O−"],
      required: true,
    },
    dob: { type: Date },
    image_url: {
      type: String,
      required: [true, "Image URL is required"],
    },
    image_public_id: {
      type: String,
      required: [true, "Image public ID is required"],
    },
  },
  { timestamps: true }
);

StudentSchema.index({ name: 1 });
StudentSchema.index({ mobileNumber: 1 });
StudentSchema.index({ academicStatus: 1 });

export const StudentModel: Model<StudentDocument> =
  models?.Student || model<StudentDocument>("Student", StudentSchema);
