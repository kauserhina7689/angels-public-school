import { Types, FilterQuery } from "mongoose";
import { getISTMiddayDate } from "@/lib/utils";
import { AttendanceModel, attendanceDocument } from "@/server/DB/models/attendance";
import { AttendanceStatusType } from "@/types/school";

export interface AttendanceRecord {
  _id?: string;
  class_id: string;
  student_id: string;
  date: string;
  status: AttendanceStatusType;
}

export async function getDailyAttendanceService(date?: string, classId?: string): Promise<AttendanceRecord[]> {
  const filter: FilterQuery<attendanceDocument> = {
    date: getISTMiddayDate(date),
  };
  if (classId && Types.ObjectId.isValid(classId)) {
    filter.class_id = new Types.ObjectId(classId);
  }

  const attendance = await AttendanceModel.find(filter)
    .select("student_id class_id date status")
    .limit(1000)
    .lean();

  return attendance.map((doc) => ({
    _id: (doc._id as Types.ObjectId)?.toString(),
    class_id: (doc.class_id as Types.ObjectId)?.toString(),
    student_id: (doc.student_id as Types.ObjectId)?.toString(),
    date: doc.date instanceof Date ? doc.date.toISOString().split("T")[0] : String(doc.date),
    status: (doc.status as AttendanceStatusType) || "present",
  }));
}
