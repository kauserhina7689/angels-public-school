import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { listMarksService } from "@/server/services/marks/list-marks.service";
import { saveMarkService } from "@/server/services/marks/save-mark.service";
import { listMarksQuerySchema, saveMarkSchema } from "@/server/validators/marks.validator";
import { requireClassAccess } from "@/server/auth/authorization";

export const GET = route(
  withSession(async (req: NextRequest, ctx, { user, sessionId }) => {
    const query = listMarksQuerySchema.parse({
      classname: req.nextUrl.searchParams.get("classname"),
      subject: req.nextUrl.searchParams.get("subject"),
      exam: req.nextUrl.searchParams.get("exam"),
    });
    await requireClassAccess(user, query.classname, sessionId);
    const marks = await listMarksService(query);
    return ok(marks, "Fetched marks successfully");
  })
);

export const POST = route(
  withSession(async (req: NextRequest, ctx, { user, sessionId }) => {
    const body = await req.json();
    const input = saveMarkSchema.parse(body);
    await requireClassAccess(user, input.classId, sessionId);
    await saveMarkService(input);
    return ok(null, "Saved marks successfully");
  })
);
