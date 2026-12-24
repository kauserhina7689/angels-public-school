import mongoose, { Schema, Document, Types } from "mongoose";

export interface IRolloverStudentDraft extends Document {
  jobId: Types.ObjectId;
  studentId: Types.ObjectId;
  sourceClassId: Types.ObjectId;
  targetClassId?: Types.ObjectId | null;
  action: "promote" | "repeat" | "jump" | "passed_out" | "left_school";
  newRollNumber?: string;
  remarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const RolloverStudentDraftSchema = new Schema<IRolloverStudentDraft>(
  {
    jobId: { type: Schema.Types.ObjectId, ref: "RolloverJob", required: true },
    studentId: { type: Schema.Types.ObjectId, ref: "Student", required: true },
    sourceClassId: { type: Schema.Types.ObjectId, ref: "Class", required: true },
    targetClassId: { type: Schema.Types.ObjectId, ref: "Class" },
    action: {
      type: String,
      enum: ["promote", "repeat", "jump", "passed_out", "left_school"],
      required: true,
      default: "promote",
    },
    newRollNumber: { type: String },
    remarks: { type: String },
  },
  { timestamps: true }
);

// Index to quickly fetch a class's drafts for a specific job
RolloverStudentDraftSchema.index({ jobId: 1, sourceClassId: 1 });

export const RolloverStudentDraft =
  (mongoose.models.RolloverStudentDraft as mongoose.Model<IRolloverStudentDraft>) ||
  mongoose.model<IRolloverStudentDraft>("RolloverStudentDraft", RolloverStudentDraftSchema);
