import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok, created } from "@/server/http/response";
import { listSessionsService } from "@/server/services/session/list-sessions.service";
import { createSessionService } from "@/server/services/session/create-session.service";
import { createSessionSchema } from "@/server/validators/session.validator";
import { requireRole } from "@/server/auth/authorization";

export const GET = route(
  withAuth(async (req, ctx, { user }) => {
    requireRole(user, "admin");
    const sessions = await listSessionsService();
    return ok(sessions, "Sessions retrieved successfully");
  })
);

export const POST = route(
  withAuth(async (req: NextRequest, ctx, { user }) => {
    requireRole(user, "admin");
    const body = await req.json();
    const input = createSessionSchema.parse(body);
    const session = await createSessionService(input);
    return created(session, "Session created successfully");
  })
);
