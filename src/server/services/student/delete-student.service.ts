import { StudentModel } from "@/server/DB/models/student";
import { ClassStudentRelationModel } from "@/server/DB/models/ClassStudentRelation";
import { MarksModel } from "@/server/DB/models/marks";
import { AttendanceModel } from "@/server/DB/models/attendance";
import { FeePaymentModel } from "@/server/DB/models/FeePayment";
import { AppError, HttpStatus } from "@/server/http/errors";
import { deleteFromCloudinary } from "@/lib/cloudinary";

export async function deleteStudentService(studentId: string): Promise<void> {
  const student = await StudentModel.findById(studentId);
  if (!student) {
    throw new AppError("Student not found", HttpStatus.NOT_FOUND);
  }

  // Pre-flight check: Cannot hard delete if they have fee transactions
  const hasTransactions = await FeePaymentModel.exists({ student_id: studentId });
  if (hasTransactions) {
    throw new AppError(
      "Cannot hard delete this student because they have recorded fee transactions. Please use 'Mark as Left / Passed Out' to archive them instead.",
      HttpStatus.BAD_REQUEST
    );
  }

  // 1. Remove student enrollments from junction table
  await ClassStudentRelationModel.deleteMany({ student_id: studentId });

  // 2. Delete all recorded marks and attendance for this student
  await MarksModel.deleteMany({ student_id: studentId });
  await AttendanceModel.deleteMany({ student_id: studentId });

  // 3. Clean up Cloudinary image if present
  if (student.image_public_id) {
    try {
      await deleteFromCloudinary(student.image_public_id);
    } catch {
      // Ignore image cleanup failure on third-party
    }
  }

  // 4. Delete the student document
  await StudentModel.findByIdAndDelete(studentId);
}
