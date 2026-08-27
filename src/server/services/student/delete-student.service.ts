import { StudentModel } from "@/server/DB/models/student";
import { ClassModel } from "@/server/DB/models/Class";
import { MarksModel } from "@/server/DB/models/marks";
import { AppError, HttpStatus } from "@/server/http/errors";
import { deleteFromCloudinary } from "@/lib/cloudinary";

export async function deleteStudentService(studentId: string): Promise<void> {
  await StudentModel.init();

  const student = await StudentModel.findById(studentId);
  if (!student) {
    throw new AppError("Student not found", HttpStatus.NOT_FOUND);
  }

  // 1. Remove student from all Class rosters
  await ClassModel.updateMany(
    { students: studentId },
    { $pull: { students: studentId } }
  );

  // 2. Delete all recorded marks for this student
  await MarksModel.deleteMany({ student_id: studentId });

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
