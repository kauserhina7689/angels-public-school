export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { getRolloverPreviewService } from "@/server/services/rollover/get-rollover-preview.service";
import { AppError, HttpStatus } from "@/server/http/errors";
import { requireRole } from "@/server/auth/authorization";

export const GET = route(
  withAuth(async (req: NextRequest, ctx, { user }) => {
    requireRole(user, "admin");
    const { searchParams } = new URL(req.url);
    const sourceSessionId = searchParams.get("sourceSessionId");
    const targetSessionId = searchParams.get("targetSessionId");

    if (!sourceSessionId || !targetSessionId) {
      throw new AppError(
        "sourceSessionId and targetSessionId query parameters are required",
        HttpStatus.BAD_REQUEST
      );
    }

    const preview = await getRolloverPreviewService(sourceSessionId, targetSessionId);
    return ok(preview, "Rollover preview generated successfully");
  })
);
