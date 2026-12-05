import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { updateClassService } from "@/server/services/class/update-class.service";
import { classInputSchema } from "@/server/validators/class.validator";
import { requireRole } from "@/server/auth/authorization";

interface Params {
  params: Promise<{ id: string }>;
}

export const PATCH = route<Params>(
  withSession<Params>(async (req: NextRequest, { params }, { user }) => {
    requireRole(user, "admin");
    const { id } = await params;
    const body = await req.json();
    const input = classInputSchema.parse(body);
    await updateClassService(id, input);
    return ok(null, "Updated class successfully");
  })
);
