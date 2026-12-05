import { getExamMaxMarks, isExamValidForCategory } from "@/config/exams.config";
import { ClassModel } from "@/server/DB/models/Class";
import { MarksModel } from "@/server/DB/models/marks";
import { SaveAllMarksInput } from "@/server/validators/marks.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

export async function saveAllMarksService(input: SaveAllMarksInput): Promise<void> {
  const cls = await ClassModel.findById(input.classId).select("_id category").lean();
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

  const max = getExamMaxMarks(input.examType, cls.category);
  const operations = input.marks.map((mark) => ({
    updateOne: {
      filter: {
        examType: input.examType,
        class_id: input.classId,
        subject_id: input.subjectId,
        student_id: mark.studentId,
      },
      update: {
        $set: { obtained: mark.obtained, absent: mark.absent },
        $setOnInsert: { max },
      },
      upsert: true,
    },
  }));

  if (operations.length > 0) {
    await MarksModel.bulkWrite(operations, { ordered: false });
  }
}
