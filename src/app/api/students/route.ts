import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withSession } from "@/server/http/auth";
import { created, ok } from "@/server/http/response";
import { createStudentService } from "@/server/services/student/create-student.service";
import { listStudentsService } from "@/server/services/student/list-students.service";
import { studentInputSchema } from "@/server/validators/student.validator";
import { AppError, HttpStatus } from "@/server/http/errors";
import { requireRole } from "@/server/auth/authorization";

export const dynamic = "force-dynamic";

export const GET = route(
  withSession(async (req: NextRequest, ctx, { sessionId, user }) => {
    requireRole(user, "admin", "teacher", "accountant");
    const url = new URL(req.url);
    const page = parseInt(url.searchParams.get("page") || "1", 10);
    const limit = parseInt(url.searchParams.get("limit") || "10", 10);
    const search = url.searchParams.get("search") || undefined;
    const classId = url.searchParams.get("classId") || undefined;
    const bloodGroup = url.searchParams.get("bloodGroup") || undefined;
    const academicStatus = url.searchParams.get("academicStatus") || "active"; // Default active
    const sortBy = (url.searchParams.get("sortBy") as "roll" | "name" | "serial") || undefined;
    const sortOrder = (url.searchParams.get("sortOrder") as "asc" | "desc") || undefined;

    const result = await listStudentsService({
      sessionId,
      page,
      limit,
      search,
      classId,
      bloodGroup,
      academicStatus,
      sortBy,
      sortOrder,
    });
    return ok(result, "Students fetched successfully");
  })
);

export const POST = route(
  withSession(async (req: NextRequest, ctx, { sessionId, user }) => {
    requireRole(user, "admin");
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
