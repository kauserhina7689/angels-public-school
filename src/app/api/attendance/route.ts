import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { markAttendanceService } from "@/server/services/attendance/mark-attendance.service";
import { markAttendanceSchema } from "@/server/validators/attendance.validator";

export const POST = route(
  withSession(async (req: NextRequest) => {
    const body = await req.json();
    console.log("=== INCOMING POST /api/attendance ===");
    console.log("BODY:", JSON.stringify(body, null, 2));

    const input = markAttendanceSchema.parse(body);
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
