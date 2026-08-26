import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { markAttendanceService } from "@/server/services/attendance/mark-attendance.service";
import { markAttendanceSchema } from "@/server/validators/attendance.validator";

export const POST = route(
  withSession(async (req: NextRequest) => {
    const body = await req.json();
    const input = markAttendanceSchema.parse(body);
    const result = await markAttendanceService(input);
    const message =
      result.inserted === 0
        ? "No new attendance. All already marked."
        : `Marked ${result.inserted} students absent.`;
    return ok(result, message);
  })
);
