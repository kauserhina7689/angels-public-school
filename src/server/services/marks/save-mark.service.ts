import { getExamMaxMarks, isExamValidForCategory } from "@/config/exams.config";
import { ClassModel } from "@/server/DB/models/Class";
import { MarksModel } from "@/server/DB/models/marks";
import { SaveMarkInput } from "@/server/validators/marks.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function saveMarkService(input: SaveMarkInput): Promise<void> {
  const cls = await ClassModel.findById(input.classId);
  if (!cls) {
    throw new AppError("Class not found.", HttpStatus.NOT_FOUND);
  }
  if (!isExamValidForCategory(input.examType, cls.category)) {
    throw new AppError(
      `Exam "${input.examType}" is not valid for class category "${cls.category}".`,
      HttpStatus.BAD_REQUEST,
      [{ field: "examType", message: `Not a valid exam for this class's category.` }]
    );
  }

  await MarksModel.findOneAndUpdate(
    {
      examType: input.examType,
      class_id: input.classId,
      subject_id: input.subjectId,
      student_id: input.studentId,
    },
    {
      $set: { obtained: input.obtained, absent: input.absent },
      $setOnInsert: { max: getExamMaxMarks(input.examType, cls.category) },
    },
    { upsert: true, new: true, runValidators: true }
  );
}
