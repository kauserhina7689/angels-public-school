import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { listMarksService } from "@/server/services/marks/list-marks.service";
import { saveMarkService } from "@/server/services/marks/save-mark.service";
import { listMarksQuerySchema, saveMarkSchema } from "@/server/validators/marks.validator";

export const GET = route(
  withSession(async (req: NextRequest) => {
    const query = listMarksQuerySchema.parse({
      classname: req.nextUrl.searchParams.get("classname"),
      subject: req.nextUrl.searchParams.get("subject"),
      exam: req.nextUrl.searchParams.get("exam"),
    });
    const marks = await listMarksService(query);
    return ok(marks, "Fetched marks successfully");
  })
);

export const POST = route(
  withSession(async (req: NextRequest) => {
    const body = await req.json();
    const input = saveMarkSchema.parse(body);
    await saveMarkService(input);
    return ok(null, "Saved marks successfully");
  })
);
