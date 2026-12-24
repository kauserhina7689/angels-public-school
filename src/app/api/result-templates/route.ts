import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok, created } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { createResultTemplateSchema } from "@/server/validators/result-template.validator";
import { listResultTemplatesService } from "@/server/services/result-template/list-result-templates.service";
import { createResultTemplateService } from "@/server/services/result-template/create-result-template.service";

export const GET = route(
  withSession(async (_req: NextRequest, _ctx, { sessionId, user }) => {
    requireRole(user, "admin", "teacher");
    const templates = await listResultTemplatesService(sessionId);
    return ok(templates, "Fetched result templates");
  })
);

export const POST = route(
  withSession(async (req: NextRequest, _ctx, { sessionId, user }) => {
    requireRole(user, "admin");
    const body = await req.json();
    const input = createResultTemplateSchema.parse(body);
    const tpl = await createResultTemplateService(sessionId, input);
    return created(tpl, "Result template created");
  })
);
