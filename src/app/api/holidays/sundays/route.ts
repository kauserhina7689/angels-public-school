import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { markSundaysService } from "@/server/services/holiday/mark-sundays.service";

export const POST = route(
  withSession(async (req, ctx, { sessionId }) => {
    const result = await markSundaysService(sessionId);
    return ok(result, `Successfully marked ${result.count} Sundays as holidays`);
  })
);
