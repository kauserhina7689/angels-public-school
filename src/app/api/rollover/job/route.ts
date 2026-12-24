export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { AppError, HttpStatus } from "@/server/http/errors";
import { requireRole } from "@/server/auth/authorization";
import {
  getActiveRolloverJobService,
  startRolloverJobService,
  cancelRolloverJobService,
  updateRolloverJobStatusService,
  updateRolloverClassMappingService,
} from "@/server/services/rollover/job.service";
import { z } from "zod";

export const GET = route(
  withAuth(async (req: NextRequest, ctx, { user }) => {
    requireRole(user, "admin");
    const job = await getActiveRolloverJobService();
    return ok({ job }, "Active rollover job fetched successfully");
  })
);

export const POST = route(
  withAuth(async (req: NextRequest, ctx, { user }) => {
    requireRole(user, "admin");
    const body = await req.json();
    const schema = z.object({
      sourceSessionId: z.string(),
      targetSessionId: z.string(),
    });
    const parsed = schema.parse(body);
    const job = await startRolloverJobService(parsed.sourceSessionId, parsed.targetSessionId, user._id);
    return ok({ job }, "Rollover job started");
  })
);

export const PUT = route(
  withAuth(async (req: NextRequest, ctx, { user }) => {
    requireRole(user, "admin");
    const body = await req.json();
    const schema = z.object({
      jobId: z.string(),
      status: z.enum(["SETUP", "CLASSES_COPIED", "STUDENTS_MAPPED"]).optional(),
      sourceClassId: z.string().optional(),
      targetClassId: z.string().nullable().optional(),
    });
    const parsed = schema.parse(body);

    if (parsed.sourceClassId !== undefined) {
      const job = await updateRolloverClassMappingService(
        parsed.jobId,
        parsed.sourceClassId,
        parsed.targetClassId ?? null
      );
      return ok({ job }, "Class mapping updated");
    }

    if (parsed.status) {
      const job = await updateRolloverJobStatusService(parsed.jobId, parsed.status);
      return ok({ job }, "Rollover job updated");
    }

    throw new AppError("Invalid update payload", HttpStatus.BAD_REQUEST);
  })
);

export const DELETE = route(
  withAuth(async (req: NextRequest, ctx, { user }) => {
    requireRole(user, "admin");
    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get("jobId");
    if (!jobId) throw new AppError("jobId is required", HttpStatus.BAD_REQUEST);
    await cancelRolloverJobService(jobId);
    return ok({}, "Rollover job cancelled");
  })
);
