import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { updateSessionService } from "@/server/services/session/update-session.service";
import { updateSessionSchema } from "@/server/validators/session.validator";

interface Params {
  params: Promise<{ id: string }>;
}

export const PATCH = route<Params>(
  withAuth<Params>(async (req: NextRequest, { params }) => {
    const { id } = await params;
    const body = await req.json();
    const input = updateSessionSchema.parse(body);
    const session = await updateSessionService(id, input);
    return ok(session, "Session updated successfully");
  })
);
