import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok, created } from "@/server/http/response";
import { listAssignmentsService } from "@/server/services/assignment/list-assignments.service";
import { createAssignmentService } from "@/server/services/assignment/create-assignment.service";
import { createAssignmentSchema } from "@/server/validators/assignment.validator";

export const GET = route(
  withSession(async (req, ctx, { sessionId }) => {
    const assignments = await listAssignmentsService(sessionId);
    return ok(assignments, "Fetched assignments successfully");
  })
);

export const POST = route(
  withSession(async (req: NextRequest, ctx, { sessionId }) => {
    const body = await req.json();
    const input = createAssignmentSchema.parse(body);
    await createAssignmentService(sessionId, input);
    return created(null, "Assignment added successfully");
  })
);
