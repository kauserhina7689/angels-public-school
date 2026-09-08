export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { promoteStudentsInputSchema } from "@/server/validators/rollover.validator";
import { promoteStudentsService } from "@/server/services/rollover/promote-students.service";

export const POST = route(
  withAuth(async (req: NextRequest) => {
    const body = await req.json();
    const input = promoteStudentsInputSchema.parse(body);
    const result = await promoteStudentsService(input);
    return ok(
      result,
      `Successfully processed ${result.totalProcessed} student transitions (${result.promotedCount} promoted, ${result.repeatedCount} repeated, ${result.jumpedCount} jumped, ${result.passedOutCount} passed out, ${result.leftSchoolCount} left)`
    );
  })
);
