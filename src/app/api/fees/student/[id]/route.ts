export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { getStudentFeeDetailsService } from "@/server/services/fees/get-student-fee-details.service";

export const GET = route(
  withSession(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }, { sessionId, user }) => {
    requireRole(user, "admin", "accountant");
    const { id } = await ctx.params;
    const details = await getStudentFeeDetailsService(sessionId, id);
    return ok(details, "Student fee details retrieved successfully");
  })
);
