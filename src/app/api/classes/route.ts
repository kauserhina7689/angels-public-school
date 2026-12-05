export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok, created } from "@/server/http/response";
import { listClassesService } from "@/server/services/class/list-classes.service";
import { createClassService } from "@/server/services/class/create-class.service";
import { classInputSchema } from "@/server/validators/class.validator";
import { requireRole } from "@/server/auth/authorization";

export const GET = route(
  withSession(async (req, ctx, { sessionId, user }) => {
    requireRole(user, "admin", "teacher", "accountant");
    const classes = await listClassesService(sessionId, user.role === "teacher" ? user._id : undefined);
    return ok(classes, "Classes fetched successfully");
  })
);

export const POST = route(
  withSession(async (req: NextRequest, ctx, { sessionId, user }) => {
    requireRole(user, "admin");
    const body = await req.json();
    const input = classInputSchema.parse(body);
    await createClassService(sessionId, input);
    return created(null, "Added class successfully");
  })
);

// Force recompile: 1787764085992
// Force recompile: 1787764102709
