import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { getDailyAttendanceService } from "@/server/services/attendance/get-daily-attendance.service";

export const dynamic = "force-dynamic";

export const GET = route(
  withSession(async (req: NextRequest) => {
    const date = req.nextUrl.searchParams.get("date") ?? undefined;
    const classId = req.nextUrl.searchParams.get("class_id") ?? undefined;
    const attendance = await getDailyAttendanceService(date, classId);
    return ok(attendance, "Attendance fetched successfully");
  })
);
