export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { listFeeTransactionsService } from "@/server/services/fees/list-fee-transactions.service";

export const GET = route(
  withSession(async (req: NextRequest, ctx, { sessionId, user }) => {
    requireRole(user, "admin", "accountant");
    const url = new URL(req.url);
    const classId = url.searchParams.get("classId") || undefined;
    const studentId = url.searchParams.get("studentId") || undefined;
    const paymentMode = url.searchParams.get("paymentMode") || undefined;
    const status = url.searchParams.get("status") || undefined;
    const startDate = url.searchParams.get("startDate") || undefined;
    const endDate = url.searchParams.get("endDate") || undefined;
    const search = url.searchParams.get("search") || undefined;
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const limit = parseInt(url.searchParams.get("limit") || "20", 10);

    const result = await listFeeTransactionsService({
      sessionId,
      classId,
      studentId,
      paymentMode,
      status,
      startDate,
      endDate,
      search,
      page,
      limit,
    });
    return ok(result, "Fee transactions retrieved successfully");
  })
);
