import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { requireRole } from "@/server/auth/authorization";
import { ok, created } from "@/server/http/response";
import { createUserSchema } from "@/server/validators/user.validator";
import { createUserService } from "@/server/services/user/create-user.service";
import { listUsersService } from "@/server/services/user/list-users.service";

export const GET = route(withAuth(async (req, ctx, { user }) => {
  requireRole(user, "admin");
  return ok(await listUsersService(), "Users fetched successfully");
}));

export const POST = route(withAuth(async (req: NextRequest, ctx, { user }) => {
  requireRole(user, "admin");
  return created(await createUserService(createUserSchema.parse(await req.json())), "User created successfully");
}));
