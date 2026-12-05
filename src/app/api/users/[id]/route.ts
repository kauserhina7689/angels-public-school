import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { requireRole } from "@/server/auth/authorization";
import { ok } from "@/server/http/response";
import { updateUserSchema } from "@/server/validators/user.validator";
import { updateUserService } from "@/server/services/user/update-user.service";

interface Params {
  params: Promise<{ id: string }>;
}

export const PATCH = route<Params>(
  withAuth<Params>(async (req: NextRequest, { params }, { user }) => {
    requireRole(user, "admin");
    const { id } = await params;
    const body = await req.json();
    const input = updateUserSchema.parse(body);
    const updatedUser = await updateUserService(id, input);
    return ok(updatedUser, "User updated successfully");
  })
);
