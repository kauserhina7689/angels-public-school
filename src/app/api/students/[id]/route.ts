import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { getStudentService } from "@/server/services/student/get-student.service";
import { updateStudentService } from "@/server/services/student/update-student.service";
import { deleteStudentService } from "@/server/services/student/delete-student.service";
import { updateStudentInputSchema } from "@/server/validators/student.validator";
import { AppError, HttpStatus } from "@/server/http/errors";
import { requireRole } from "@/server/auth/authorization";

interface Params {
  params: Promise<{ id: string }>;
}

export const GET = route<Params>(
  withSession<Params>(async (req, { params }, { user }) => {
    requireRole(user, "admin");
    const { id } = await params;
    const student = await getStudentService(id);
    return ok(student, "Fetched student successfully");
  })
);

export const PATCH = route<Params>(
  withSession<Params>(async (req: NextRequest, { params }, { sessionId, user }) => {
    requireRole(user, "admin");
    const { id } = await params;
    const form = await req.formData();
    const raw = form.get("data");
    if (typeof raw !== "string") {
      throw new AppError("Missing student data", HttpStatus.BAD_REQUEST);
    }
    const input = updateStudentInputSchema.parse(JSON.parse(raw));
    const file = form.get("file");

    await updateStudentService(id, sessionId, input, file instanceof File ? file : null);
    return ok(null, "Updated student successfully");
  })
);

export const DELETE = route<Params>(
  withSession<Params>(async (req, { params }, { user }) => {
    requireRole(user, "admin");
    const { id } = await params;
    await deleteStudentService(id);
    return ok(null, "Student deleted successfully");
  })
);
