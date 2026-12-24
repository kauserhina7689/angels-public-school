/* eslint-disable */
// @ts-nocheck
export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { AppError, HttpStatus } from "@/server/http/errors";
import { requireRole } from "@/server/auth/authorization";
import { executeRolloverJobService } from "@/server/services/rollover/execute.service";
import { z } from "zod";

export const POST = route(
  withAuth(async (req: NextRequest, ctx, { user }) => {
    requireRole(user, "admin");
    const body = await req.json();
    const schema = z.object({
      jobId: z.string(),
    });
    const parsed = schema.parse(body);
    const results = await executeRolloverJobService(parsed.jobId);
    return ok(results, "Rollover completed successfully");
  })
);
