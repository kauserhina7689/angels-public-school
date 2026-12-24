export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { searchStudentsService } from "@/server/services/student/search-students.service";

export const GET = route(
  withSession(async (req: NextRequest, ctx, { sessionId, user }) => {
    requireRole(user, "admin", "teacher", "accountant");
    const url = new URL(req.url);
    const query = url.searchParams.get("q") || "";
    const classId = url.searchParams.get("classId") || undefined;
    const limit = parseInt(url.searchParams.get("limit") || "15", 10);

    const results = await searchStudentsService({
      sessionId,
      query,
      classId,
      limit,
    });

    return ok(results, "Search completed successfully");
  })
);
