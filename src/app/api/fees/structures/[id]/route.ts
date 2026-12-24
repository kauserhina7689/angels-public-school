export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import {
  updateFeeStructureService,
  deleteFeeStructureService,
} from "@/server/services/fees/create-fee-structure.service";
import { updateFeeStructureSchema } from "@/server/validators/fees.validator";

export const PATCH = route(
  withSession(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }, { user }) => {
    requireRole(user, "admin");
    const { id } = await ctx.params;
    const body = await req.json();
    const input = updateFeeStructureSchema.parse(body);
    const updated = await updateFeeStructureService(id, input);
    return ok(updated, "Fee structure updated successfully");
  })
);

export const DELETE = route(
  withSession(async (req: NextRequest, ctx: { params: Promise<{ id: string }> }, { user }) => {
    requireRole(user, "admin");
    const { id } = await ctx.params;
    await deleteFeeStructureService(id);
    return ok(null, "Fee structure deleted successfully");
  })
);
