import mongoose from "mongoose";
import { StudentModel } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { AppError, HttpStatus } from "@/server/http/errors";

export interface UpdateAcademicStatusParams {
  studentId: string;
  status: "active" | "passed_out" | "left_school";
  reason?: string;
  date?: string;
  sessionId?: string; // Optional context
}

export async function updateAcademicStatusService(
  params: UpdateAcademicStatusParams
): Promise<void> {
  const { studentId, status, reason, date, sessionId } = params;

  const student = await StudentModel.findById(studentId);
  if (!student) {
    throw new AppError("Student not found", HttpStatus.NOT_FOUND);
  }

  // Update status
  student.academicStatus = status;

  if (status !== "active") {
    // Determine the class the student was in (if any) to store in exitDetails
    let fromClassId;
    if (sessionId) {
      const relation = await ClassStudentRelationModel.findOne({
        student_id: studentId,
        session_id: sessionId,
      });
      if (relation) {
        fromClassId = relation.class_id;
      }
    }

    student.exitDetails = {
      reason: reason || "",
      date: date ? new Date(date) : new Date(),
      fromSessionId: sessionId ? new mongoose.Types.ObjectId(sessionId) : undefined,
      fromClassId: fromClassId,
    };
  } else {
    // Clear exit details if marked active again
    student.exitDetails = undefined;
  }

  await student.save();
}
