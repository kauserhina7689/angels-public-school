export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { AppError, HttpStatus } from "@/server/http/errors";
import { requireRole } from "@/server/auth/authorization";
import {
  getRolloverDraftsForClassService,
  getAllRolloverDraftsForJobService,
  saveRolloverDraftsForClassService,
} from "@/server/services/rollover/draft.service";
import { z } from "zod";

export const GET = route(
  withAuth(async (req: NextRequest, ctx, { user }) => {
    requireRole(user, "admin");
    const { searchParams } = new URL(req.url);
    const jobId = searchParams.get("jobId");
    const sourceClassId = searchParams.get("sourceClassId");
    
    if (!jobId) {
      throw new AppError("jobId is required", HttpStatus.BAD_REQUEST);
    }
    
    if (!sourceClassId || sourceClassId === "all") {
      const drafts = await getAllRolloverDraftsForJobService(jobId);
      return ok({ drafts }, "All drafts fetched");
    }

    const drafts = await getRolloverDraftsForClassService(jobId, sourceClassId);
    return ok({ drafts }, "Drafts fetched");
  })
);

export const PUT = route(
  withAuth(async (req: NextRequest, ctx, { user }) => {
    requireRole(user, "admin");
    const body = await req.json();
    const schema = z.object({
      jobId: z.string(),
      sourceClassId: z.string(),
      drafts: z.array(z.any()), // Can be typed more strictly
    });
    const parsed = schema.parse(body);
    await saveRolloverDraftsForClassService(parsed.jobId, parsed.sourceClassId, parsed.drafts);
    return ok({}, "Drafts saved");
  })
);
