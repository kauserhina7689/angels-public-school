import { startOfMonth, endOfMonth, parseISO } from "date-fns";
import { AttendanceModel } from "@/server/DB/models/attendance";
import { AttendanceRecord } from "./get-daily-attendance.service";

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

export async function getMonthlyAttendanceService(date?: string): Promise<AttendanceRecord[]> {
  const baseDate = date ? parseISO(date) : new Date();
  const start = startOfMonth(baseDate);
  const end = endOfMonth(baseDate);

  const attendance = await AttendanceModel.find({
    date: { $gte: start, $lte: end },
  }).select("student_id class_id date");

  return attendance.map(({ class_id, student_id, date }) => ({
    class_id: class_id.toString(),
    student_id: student_id.toString(),
    date: formatIST(date),
  }));
}
