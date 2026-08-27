import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { created, ok } from "@/server/http/response";
import { createStudentService } from "@/server/services/student/create-student.service";
import { listStudentsService } from "@/server/services/student/list-students.service";
import { studentInputSchema } from "@/server/validators/student.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

export const GET = route(
  withSession(async (req, ctx, { sessionId }) => {
    const students = await listStudentsService(sessionId);
    return ok(students, "Students fetched successfully");
  })
);

export const POST = route(
  withSession(async (req: NextRequest, ctx, { sessionId }) => {
    const form = await req.formData();
    const raw = form.get("data");
    if (typeof raw !== "string") {
      throw new AppError("Missing student data", HttpStatus.BAD_REQUEST);
    }
    const input = studentInputSchema.parse(JSON.parse(raw));

    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new AppError("Student photo is required", HttpStatus.BAD_REQUEST, [
        { field: "file", message: "Please upload a valid image file" },
      ]);
    }

    await createStudentService(sessionId, input, file);
    return created(null, "Added student successfully");
  })
);
