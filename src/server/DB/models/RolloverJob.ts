import mongoose, { Schema, Document, Types } from "mongoose";

export interface ClassMapping {
  sourceClassId: Types.ObjectId;
  targetClassId?: Types.ObjectId | null;
  action: "mapped" | "skip";
}

export interface IRolloverJob extends Document {
  sourceSessionId: Types.ObjectId;
  targetSessionId: Types.ObjectId;
  status: "SETUP" | "CLASSES_COPIED" | "STUDENTS_MAPPED" | "COMPLETED";
  classMappings: ClassMapping[];
  startedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const RolloverJobSchema = new Schema<IRolloverJob>(
  {
    sourceSessionId: { type: Schema.Types.ObjectId, ref: "Session", required: true },
    targetSessionId: { type: Schema.Types.ObjectId, ref: "Session", required: true },
    status: {
      type: String,
      enum: ["SETUP", "CLASSES_COPIED", "STUDENTS_MAPPED", "COMPLETED"],
      default: "SETUP",
    },
    classMappings: [
      {
        sourceClassId: { type: Schema.Types.ObjectId, ref: "Class", required: true },
        targetClassId: { type: Schema.Types.ObjectId, ref: "Class" },
        action: { type: String, enum: ["mapped", "skip"], default: "mapped" },
      },
    ],
    startedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

// Only one active job should exist in the whole system unless completed/cancelled.
// Actually, multiple admins could theoretically start it, but it's better to restrict.
// We can just rely on the controller logic to enforce this.

export const RolloverJob =
  (mongoose.models.RolloverJob as mongoose.Model<IRolloverJob>) ||
  mongoose.model<IRolloverJob>("RolloverJob", RolloverJobSchema);
