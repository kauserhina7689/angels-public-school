import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { getTabulationService } from "@/server/services/result/get-tabulation.service";
import { AppError, HttpStatus } from "@/server/http/errors";
import { requireClassAccess } from "@/server/auth/authorization";

export const GET = route(
  withSession(async (req: NextRequest, ctx, { sessionId, user }) => {
    const classId = req.nextUrl.searchParams.get("classId");
    if (!classId) {
      throw new AppError("classId is required", HttpStatus.BAD_REQUEST);
    }
    await requireClassAccess(user, classId, sessionId);
    const data = await getTabulationService(sessionId, classId);
    return ok(data, "Fetched tabulation successfully");
  })
);
