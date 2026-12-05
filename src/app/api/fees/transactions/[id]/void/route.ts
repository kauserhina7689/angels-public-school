export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { voidFeeTransactionService } from "@/server/services/fees/void-fee-transaction.service";
import { voidPaymentSchema } from "@/server/validators/fees.validator";

export const POST = route(
  withSession(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }, { user }) => {
    requireRole(user, "admin");
    const { id } = await ctx.params;
    const body = await req.json();
    const input = voidPaymentSchema.parse(body);
    const voided = await voidFeeTransactionService(id, input.reason);
    return ok(voided, "Payment voided successfully");
  })
);
