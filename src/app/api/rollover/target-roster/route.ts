export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { getTargetClassRosterService } from "@/server/services/rollover/get-target-class-roster.service";
import { AppError, HttpStatus } from "@/server/http/errors";

export const GET = route(
  withAuth(async (req: NextRequest) => {
    const { searchParams } = new URL(req.url);
    const targetSessionId = searchParams.get("targetSessionId");
    const targetClassId = searchParams.get("targetClassId");

    if (!targetSessionId || !targetClassId) {
      throw new AppError(
        "targetSessionId and targetClassId query parameters are required",
        HttpStatus.BAD_REQUEST
      );
    }

    const result = await getTargetClassRosterService(targetSessionId, targetClassId);
    return ok(result, "Target class roster fetched successfully");
  })
);
