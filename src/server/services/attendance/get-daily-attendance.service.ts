import { ObjectId } from "mongoose";
import { getISTMiddayDate } from "@/lib/utils";
import { AttendanceModel } from "@/server/DB/models/attendance";

interface AttendanceByDayType {
  student_id: ObjectId;
  class_id: ObjectId;
  date: Date;
}

export interface AttendanceRecord {
  class_id: string;
  student_id: string;
  date: string;
}

function formatIST(date: Date) {
  return date.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export async function getDailyAttendanceService(date?: string): Promise<AttendanceRecord[]> {
  const attendance: AttendanceByDayType[] = await AttendanceModel.find({
    date: getISTMiddayDate(date),
  }).select("student_id class_id date");

  return attendance.map(({ class_id, date, student_id }) => ({
    class_id: class_id.toString(),
    student_id: student_id.toString(),
    date: formatIST(date),
  }));
}
