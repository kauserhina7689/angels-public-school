import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok, created } from "@/server/http/response";
import { listAssignmentsService } from "@/server/services/assignment/list-assignments.service";
import { createAssignmentService } from "@/server/services/assignment/create-assignment.service";
import { createAssignmentSchema } from "@/server/validators/assignment.validator";
import { requireClassAccess, requireRole } from "@/server/auth/authorization";

export const GET = route(
  withSession(async (req, ctx, { sessionId, user }) => {
    requireRole(user, "admin", "teacher");
    const assignments = await listAssignmentsService(sessionId, user.role === "teacher" ? user._id : undefined);
    return ok(assignments, "Fetched assignments successfully");
  })
);

export const POST = route(
  withSession(async (req: NextRequest, ctx, { sessionId, user }) => {
    const body = await req.json();
    const input = createAssignmentSchema.parse(body);
    await requireClassAccess(user, input.class_id, sessionId);
    await createAssignmentService(sessionId, input);
    return created(null, "Assignment added successfully");
  })
);
