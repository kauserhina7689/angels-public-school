import { NextRequest } from "next/server";
import { z } from "zod";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { updateSessionService } from "@/server/services/session/update-session.service";
import { deleteSessionCascadeService } from "@/server/services/session/delete-session.service";
import { updateSessionSchema } from "@/server/validators/session.validator";

const SESSION_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const deleteSessionSchema = z.object({
  confirmName: z.string().trim().min(1, "Please type the session name to confirm"),
});

interface Params {
  params: Promise<{ id: string }>;
}

export const PATCH = route<Params>(
  withAuth<Params>(async (req: NextRequest, { params }, { user }) => {
    requireRole(user, "admin");
    const { id } = await params;
    const body = await req.json();
    const input = updateSessionSchema.parse(body);
    const session = await updateSessionService(id, input);
    return ok(session, "Session updated successfully");
  })
);

export const DELETE = route<Params>(
  withAuth<Params>(async (req: NextRequest, { params }, { user }) => {
    requireRole(user, "admin");
    const { id } = await params;
    const body = await req.json();
    const { confirmName } = deleteSessionSchema.parse(body);
    const result = await deleteSessionCascadeService(id, confirmName);

    const response = ok(
      result,
      `Session "${result.deletedSessionName}" and all related records deleted`
    );

    if (req.cookies.get("session")?.value === id && result.nextSessionId) {
      response.cookies.set("session", result.nextSessionId, {
        maxAge: SESSION_COOKIE_MAX_AGE_SECONDS,
      });
    }

    return response;
  })
);
