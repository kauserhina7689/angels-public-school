import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { updateOptionalSubjectsService } from "@/server/services/class/update-optional-subjects.service";
import { requireRole } from "@/server/auth/authorization";

interface Params {
  params: Promise<{ id: string }>;
}

export const POST = route<Params>(
  withSession<Params>(async (req: NextRequest, { params }, { user }) => {
    requireRole(user, "admin");
    const { id } = await params;
    const body = await req.json();
    
    // basic validation
    if (!body.sessionId || !Array.isArray(body.assignments)) {
      throw new Error("Invalid payload format");
    }

    await updateOptionalSubjectsService({
      classId: id,
      sessionId: body.sessionId,
      assignments: body.assignments
    });
    
    return ok(null, "Optional subjects updated successfully");
  })
);
