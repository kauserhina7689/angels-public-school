export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok, created } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { listFeeStructuresService } from "@/server/services/fees/list-fee-structures.service";
import { createFeeStructureService } from "@/server/services/fees/create-fee-structure.service";
import { createFeeStructureSchema } from "@/server/validators/fees.validator";

export const GET = route(
  withSession(async (req, ctx, { sessionId, user }) => {
    requireRole(user, "admin", "accountant");
    const structures = await listFeeStructuresService(sessionId);
    return ok(structures, "Fee structures retrieved successfully");
  })
);

export const POST = route(
  withSession(async (req: NextRequest, ctx, { sessionId, user }) => {
    requireRole(user, "admin");
    const body = await req.json();
    const input = createFeeStructureSchema.parse(body);
    const createdStructure = await createFeeStructureService(sessionId, input);
    return created(createdStructure, "Fee structure created successfully");
  })
);
