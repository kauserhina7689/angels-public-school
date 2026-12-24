import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { requireRole } from "@/server/auth/authorization";
import { getSessionDeletePreviewService } from "@/server/services/session/delete-session.service";

interface Params {
  params: Promise<{ id: string }>;
}

export const GET = route<Params>(
  withAuth<Params>(async (_req: NextRequest, { params }, { user }) => {
    requireRole(user, "admin");
    const { id } = await params;
    const preview = await getSessionDeletePreviewService(id);
    return ok(preview, "Loaded session delete preview");
  })
);
