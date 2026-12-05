import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { saveAllMarksService } from "@/server/services/marks/save-all-marks.service";
import { saveAllMarksSchema } from "@/server/validators/marks.validator";
import { requireClassAccess } from "@/server/auth/authorization";

export const POST = route(
  withSession(async (req: NextRequest, ctx, { user, sessionId }) => {
    const body = await req.json();
    const input = saveAllMarksSchema.parse(body);
    await requireClassAccess(user, input.classId, sessionId);
    await saveAllMarksService(input);
    return ok(null, "All marks saved successfully");
  })
);
