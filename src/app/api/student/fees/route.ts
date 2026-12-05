export const dynamic = "force-dynamic";
import { NextRequest } from "next/server";
import { route } from "@/server/http/handler";
import { withAuth } from "@/server/http/auth";
import { ok } from "@/server/http/response";
import { AppError, HttpStatus } from "@/server/http/errors";
import { StudentModel } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { Session } from "@/server/DB/models/session";
import { getStudentFeeDetailsService } from "@/server/services/fees/get-student-fee-details.service";

export const GET = route(
  withAuth(async (req: NextRequest, ctx, { user }) => {
    if (user.role !== "student") {
      throw new AppError("Access forbidden: Only students can access this endpoint", HttpStatus.FORBIDDEN);
    }

    const studentDoc = await StudentModel.findById(user._id).lean();
    if (!studentDoc) {
      throw new AppError("Student not found", HttpStatus.NOT_FOUND);
    }

    // Get active session or latest student session
    let sessionId = req.headers.get("x-session-id") ?? req.cookies.get("session")?.value;
    if (!sessionId) {
      const activeSession = await Session.findOne({}).sort({ startDate: -1 }).select("_id").lean();
      if (activeSession) {
        sessionId = String((activeSession as Record<string, unknown>)._id);
      } else {
        const lastEnrollment = await ClassStudentRelationModel.findOne({ student_id: user._id })
          .sort({ createdAt: -1 })
          .select("session_id")
          .lean();
        if (lastEnrollment) {
          sessionId = String(lastEnrollment.session_id);
        }
      }
    }

    if (!sessionId) {
      throw new AppError("No academic session found", HttpStatus.BAD_REQUEST);
    }

    const details = await getStudentFeeDetailsService(sessionId, user._id);
    return ok(details, "Fee details retrieved successfully");
  })
);
