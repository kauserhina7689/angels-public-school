export const dynamic = "force-dynamic";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { listPopulatedClassesService } from "@/server/services/class/list-populated-classes.service";

export const GET = route(
  withSession(async (req, ctx, { sessionId }) => {
    const classes = await listPopulatedClassesService(sessionId);
    return ok(classes, "Classes fetched successfully");
  })
);
