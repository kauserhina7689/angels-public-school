export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { getClassRollStatusService } from "@/server/services/class/get-class-roll-status.service";
import { alignRollNumbersService } from "@/server/services/class/align-roll-numbers.service";
import { alignRollNumbersInputSchema } from "@/server/validators/roll-number.validator";
import { requireRole } from "@/server/auth/authorization";

interface Params {
  params: Promise<{ id: string }>;
}

export const GET = route<Params>(
  withSession<Params>(async (req, { params }, { sessionId, user }) => {
    requireRole(user, "admin");
    const { id: classId } = await params;
    const result = await getClassRollStatusService(sessionId, classId);
    return ok(result, "Class roll numbers retrieved successfully");
  })
);

export const POST = route<Params>(
  withSession<Params>(async (req: NextRequest, { params }, { sessionId, user }) => {
    requireRole(user, "admin");
    const { id: classId } = await params;
    const body = await req.json();
    const input = alignRollNumbersInputSchema.parse({ ...body, classId });
    const result = await alignRollNumbersService(sessionId, input);
    return ok(result, `Successfully aligned roll numbers for ${result.className}`);
  })
);
