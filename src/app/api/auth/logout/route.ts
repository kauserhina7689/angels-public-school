import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { logoutService } from "@/server/services/auth/logout.service";

export const POST = route(
  withAuth(async () => {
    await logoutService();
    return ok(null, "Logged out successfully");
  })
);
