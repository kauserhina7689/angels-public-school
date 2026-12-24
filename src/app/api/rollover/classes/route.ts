export const dynamic = "force-dynamic";

import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { created } from "@/server/http/response";
import { copyClassesInputSchema } from "@/server/validators/rollover.validator";
import { copyClassesService } from "@/server/services/rollover/copy-classes.service";

export const POST = route(
  withAuth(async (req: NextRequest) => {
    const body = await req.json();
    const input = copyClassesInputSchema.parse(body);
    const result = await copyClassesService(input);
    return created(result, `Successfully copied ${result.createdCount} classes to target session`);
  })
);
