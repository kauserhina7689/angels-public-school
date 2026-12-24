export const dynamic = "force-dynamic";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { listPopulatedClassesService } from "@/server/services/class/list-populated-classes.service";
import { requireRole } from "@/server/auth/authorization";

export const GET = route(
  withSession(async (req, ctx, { sessionId, user }) => {
    requireRole(user, "admin", "teacher", "accountant");
    const classes = await listPopulatedClassesService(sessionId, user.role === "teacher" ? user._id : undefined);
    return ok(classes, "Classes fetched successfully");
  })
);
