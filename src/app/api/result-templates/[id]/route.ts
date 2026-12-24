import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { updateResultTemplateSchema } from "@/server/validators/result-template.validator";
import { updateResultTemplateService } from "@/server/services/result-template/update-result-template.service";
import { deleteResultTemplateService } from "@/server/services/result-template/delete-result-template.service";

export const PATCH = route<{ params: Promise<{ id: string }> }>(
  withSession(async (req: NextRequest, ctx, { sessionId, user }) => {
    requireRole(user, "admin");
    const { id } = await ctx.params;
    const body = await req.json();
    const input = updateResultTemplateSchema.parse(body);
    const updated = await updateResultTemplateService(sessionId, id, input);
    return ok(updated, "Result template updated");
  })
);

export const DELETE = route<{ params: Promise<{ id: string }> }>(
  withSession(async (_req: NextRequest, ctx, { sessionId, user }) => {
    requireRole(user, "admin");
    const { id } = await ctx.params;
    await deleteResultTemplateService(sessionId, id);
    return ok(null, "Result template deleted");
  })
);
