export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { created } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { collectFeeService } from "@/server/services/fees/collect-fee.service";
import { collectFeeSchema } from "@/server/validators/fees.validator";

export const POST = route(
  withSession(async (req: NextRequest, ctx, { sessionId, user }) => {
    requireRole(user, "admin", "accountant");
    const body = await req.json();
    const input = collectFeeSchema.parse(body);
    const payment = await collectFeeService(sessionId, user._id, input);
    return created(payment, "Fee payment collected successfully");
  })
);
