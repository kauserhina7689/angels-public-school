import { Types, FilterQuery } from "mongoose";
import { startOfMonth, endOfMonth, parseISO } from "date-fns";
import { AttendanceModel, attendanceDocument } from "@/server/DB/models/attendance";
import { AttendanceRecord } from "./get-daily-attendance.service";
import { AttendanceStatusType } from "@/types/school";

export async function getMonthlyAttendanceService(date?: string, classId?: string): Promise<AttendanceRecord[]> {
  const baseDate = date ? (date.length === 7 ? parseISO(`${date}-01`) : parseISO(date)) : new Date();
  const start = startOfMonth(baseDate);
  const end = endOfMonth(baseDate);

  const filter: FilterQuery<attendanceDocument> = {
    date: { $gte: start, $lte: end },
  };

  if (classId && Types.ObjectId.isValid(classId)) {
    filter.class_id = new Types.ObjectId(classId);
  }

  const attendance = await AttendanceModel.find(filter)
    .select("student_id class_id date status")
    .limit(2000)
    .lean();

  return attendance.map((doc) => ({
    _id: (doc._id as Types.ObjectId)?.toString(),
    class_id: (doc.class_id as Types.ObjectId)?.toString(),
    student_id: (doc.student_id as Types.ObjectId)?.toString(),
    date: doc.date instanceof Date ? doc.date.toISOString().split("T")[0] : String(doc.date),
    status: (doc.status as AttendanceStatusType) || "present",
  }));
}
