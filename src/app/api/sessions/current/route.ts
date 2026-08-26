import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import {
  getCurrentSessionService,
  setCurrentSessionService,
} from "@/server/services/session/set-current-session.service";
import { setCurrentSessionSchema } from "@/server/validators/session.validator";

export const GET = route(
  withAuth(async () => {
    const current = await getCurrentSessionService();
    return ok(current, "Current session retrieved successfully");
  })
);

export const POST = route(
  withAuth(async (req: NextRequest) => {
    const body = await req.json();
    const { sessionId } = setCurrentSessionSchema.parse(body);
    const result = await setCurrentSessionService(sessionId);
    return ok(result, "Active session updated successfully");
  })
);
