import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { markAttendanceService } from "@/server/services/attendance/mark-attendance.service";
import { markAttendanceSchema } from "@/server/validators/attendance.validator";
import { requireClassAccess } from "@/server/auth/authorization";

export const POST = route(
  withSession(async (req: NextRequest, ctx, { user, sessionId }) => {
    const body = await req.json();
    console.log("=== INCOMING POST /api/attendance ===");
    console.log("BODY:", JSON.stringify(body, null, 2));

    const input = markAttendanceSchema.parse(body);
    const classIds = [...new Set(input.records.map((record) => record.class_id))];
    await Promise.all(classIds.map((classId) => requireClassAccess(user, classId, sessionId)));
    console.log("PARSED INPUT:", JSON.stringify(input, null, 2));

    const result = await markAttendanceService(input);
    console.log("SERVICE RESULT:", result);

    const totalProcessed = result.upserted + result.deleted;
    const message =
      totalProcessed === 0
        ? "Attendance records are already up to date."
        : `Successfully saved attendance (${result.upserted} saved, ${result.deleted} reset to default present).`;

    return ok(result, message);
  })
);
