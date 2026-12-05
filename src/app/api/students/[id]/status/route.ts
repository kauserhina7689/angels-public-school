// No NextRequest needed
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { updateAcademicStatusService } from "@/server/services/student/update-academic-status.service";
import { ok } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { AppError, HttpStatus } from "@/server/http/errors";

interface Params {
  params: Promise<{ id: string }>;
}

export const PATCH = route<Params>(
  withSession<Params>(async (req, { params }, { sessionId, user }) => {
    requireRole(user, "admin");
    const { id } = await params;
    const body = await req.json();
    
    const { status, reason, date } = body;
    
    if (!status || !["active", "passed_out", "left_school"].includes(status)) {
      throw new AppError("Invalid or missing status", HttpStatus.BAD_REQUEST);
    }

    await updateAcademicStatusService({
      studentId: id,
      status,
      reason,
      date,
      sessionId,
    });
    
    return ok(null, "Student academic status updated successfully");
  })
);
