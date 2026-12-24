export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { setStudentConcessionService } from "@/server/services/fees/set-student-concession.service";
import { setStudentConcessionSchema } from "@/server/validators/fees.validator";

export const POST = route(
  withSession(async (req: NextRequest, ctx, { sessionId, user }) => {
    requireRole(user, "admin", "accountant");
    const body = await req.json();
    const input = setStudentConcessionSchema.parse(body);
    const result = await setStudentConcessionService(sessionId, input);
    return ok(result, "Student fee concession updated successfully");
  })
);
