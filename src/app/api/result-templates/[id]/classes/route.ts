import { NextRequest } from "next/server";
import { z } from "zod";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { assignTemplateClassesService } from "@/server/services/result-template/assign-template-classes.service";

const assignClassesSchema = z.object({
  classIds: z.array(z.string().regex(/^[a-f\d]{24}$/i, "Invalid class id")),
});

export const PUT = route<{ params: Promise<{ id: string }> }>(
  withSession(async (req: NextRequest, ctx, { sessionId, user }) => {
    requireRole(user, "admin");
    const { id } = await ctx.params;
    const body = await req.json();
    const { classIds } = assignClassesSchema.parse(body);
    const result = await assignTemplateClassesService(sessionId, id, classIds);
    return ok(result, "Classes updated for result template");
  })
);
