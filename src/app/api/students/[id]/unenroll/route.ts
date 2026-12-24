// No NextRequest needed
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { unenrollStudentService } from "@/server/services/student/unenroll-student.service";
import { ok } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";

interface Params {
  params: Promise<{ id: string }>;
}

export const DELETE = route<Params>(
  withSession<Params>(async (_req, { params }, { sessionId, user }) => {
    requireRole(user, "admin", "teacher");
    const { id } = await params;
    
    await unenrollStudentService(id, sessionId);
    
    return ok(null, "Student unenrolled from the session successfully");
  })
);
