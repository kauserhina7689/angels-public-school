import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import { AttendanceRecord } from "./types.attendance";
import { MarkAttendanceData } from "./schema.attendance";

export async function getDailyAttendance(date?: string, classId?: string): Promise<ApiSuccess<AttendanceRecord[]>> {
  return api.get("/attendance/day", { params: { date, class_id: classId } });
}

export async function getMonthlyAttendance(date?: string, classId?: string): Promise<ApiSuccess<AttendanceRecord[]>> {
  return api.get("/attendance/month", { params: { date, class_id: classId } });
}

export async function markAttendance(data: MarkAttendanceData): Promise<ApiSuccess<{ inserted: number }>> {
  return api.post("/attendance", data);
}
