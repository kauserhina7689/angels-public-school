export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { listClassStudentsForPromotionService } from "@/server/services/rollover/list-class-students-for-promotion.service";
import { AppError, HttpStatus } from "@/server/http/errors";

export const GET = route(
  withAuth(async (req: NextRequest) => {
    const { searchParams } = new URL(req.url);
    const sourceSessionId = searchParams.get("sourceSessionId");
    const sourceClassId = searchParams.get("sourceClassId");
    const targetSessionId = searchParams.get("targetSessionId") || undefined;

    if (!sourceSessionId || !sourceClassId) {
      throw new AppError(
        "sourceSessionId and sourceClassId query parameters are required",
        HttpStatus.BAD_REQUEST
      );
    }

    const students = await listClassStudentsForPromotionService(
      sourceSessionId,
      sourceClassId,
      targetSessionId
    );
    return ok(students, "Students fetched successfully");
  })
);
