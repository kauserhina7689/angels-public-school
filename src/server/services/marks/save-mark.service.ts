import { resolveSubjectExamMaxMarks } from "@/config/exams.config";
import { ClassModel } from "@/server/DB/models/Class";
import { MarksModel } from "@/server/DB/models/marks";
import { SaveMarkInput } from "@/server/validators/marks.validator";
import { AppError, HttpStatus } from "@/server/http/errors";
import { resolveClassResultTemplate } from "@/server/services/result-template/resolve-class-template.service";

export async function saveMarkService(input: SaveMarkInput): Promise<void> {
  const cls = await ClassModel.findById(input.classId).lean();
  if (!cls) {
    throw new AppError("Class not found.", HttpStatus.NOT_FOUND);
  }

  const template = await resolveClassResultTemplate(cls);
  const examConfig = template.exams.find((e) => e.key === input.examType);
  if (!examConfig) {
    throw new AppError(
      `Exam "${input.examType}" is not configured in result template "${template.name}".`,
      HttpStatus.BAD_REQUEST,
      [{ field: "examType", message: "Not a valid exam for this class's result format." }]
    );
  }

  const subjectDoc = cls.subjects?.find((s) => s._id?.toString() === input.subjectId);
  const max = resolveSubjectExamMaxMarks(template, subjectDoc, input.examType);

  if (!input.absent && input.obtained > max) {
    throw new AppError(
      `Marks obtained (${input.obtained}) cannot exceed max marks (${max}).`,
      HttpStatus.BAD_REQUEST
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
      $set: { obtained: input.absent ? 0 : input.obtained, absent: input.absent, max },
    },
    { upsert: true, new: true, runValidators: true }
  );
}
