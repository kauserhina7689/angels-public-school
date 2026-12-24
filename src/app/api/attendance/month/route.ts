import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { getMonthlyAttendanceService } from "@/server/services/attendance/get-monthly-attendance.service";
import { requireClassAccess, requireRole } from "@/server/auth/authorization";
import { AppError, HttpStatus } from "@/server/http/errors";

export const dynamic = "force-dynamic";

export const GET = route(
  withSession(async (req: NextRequest, ctx, { user, sessionId }) => {
    const date = req.nextUrl.searchParams.get("date") ?? undefined;
    const classId = req.nextUrl.searchParams.get("class_id") ?? undefined;
    requireRole(user, "admin", "teacher");
    if (!classId && user.role === "teacher") throw new AppError("A class is required for teacher attendance access", HttpStatus.BAD_REQUEST);
    if (classId) await requireClassAccess(user, classId, sessionId);
    const attendance = await getMonthlyAttendanceService(date, classId);
    return ok(attendance, "Attendance fetched successfully");
  })
);
