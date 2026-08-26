import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { deleteAssignmentService } from "@/server/services/assignment/delete-assignment.service";

interface Params {
  params: Promise<{ id: string }>;
}

export const DELETE = route<Params>(
  withSession<Params>(async (req, { params }) => {
    const { id } = await params;
    await deleteAssignmentService(id);
    return ok(null, "Assignment deleted successfully.");
  })
);
