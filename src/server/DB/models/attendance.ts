import { attendanceType } from "@/types/school";
import { Document, Model, model, models, Schema } from "mongoose";

export interface attendanceDocument extends attendanceType, Document {}

const AttendanceSchema = new Schema<attendanceDocument>(
  {
    student_id: { type: Schema.Types.ObjectId, ref: "Student", required: true },
    class_id: { type: Schema.Types.ObjectId, ref: "Class", required: true },
    date: { type: Date, required: true },
    status: {
      type: String,
      enum: ["present", "absent", "leave"],
      default: "present",
      required: true,
    },
  },
  { timestamps: true }
);

AttendanceSchema.index(
  { student_id: 1, class_id: 1, date: 1 },
  { unique: true }
);
AttendanceSchema.index({ class_id: 1, date: 1 });
AttendanceSchema.index({ class_id: 1, date: 1, status: 1 });
AttendanceSchema.index({ date: 1 });
AttendanceSchema.index({ student_id: 1, date: 1 });

export const AttendanceModel: Model<attendanceDocument> =
  models.attendance ||
  model<attendanceDocument>("attendance", AttendanceSchema);
