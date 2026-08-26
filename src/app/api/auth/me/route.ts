import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";

export const GET = route(
  withAuth(async (req, ctx, { user }) => {
    return ok(user, "Current user retrieved successfully");
  })
);
