import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function unenrollStudentService(
  studentId: string,
  sessionId: string
): Promise<void> {
  const result = await ClassStudentRelationModel.deleteOne({
    student_id: studentId,
    session_id: sessionId,
  });

  if (result.deletedCount === 0) {
    throw new AppError(
      "Student is not enrolled in any class for this session",
      HttpStatus.NOT_FOUND
    );
  }
}
