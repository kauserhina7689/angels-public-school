import { resolveSubjectExamMaxMarks } from "@/config/exams.config";
import { ClassModel } from "@/server/DB/models/Class";
import { MarksModel } from "@/server/DB/models/marks";
import { SaveAllMarksInput } from "@/server/validators/marks.validator";
import { AppError, HttpStatus } from "@/server/http/errors";
import { resolveClassResultTemplate } from "@/server/services/result-template/resolve-class-template.service";

export async function saveAllMarksService(input: SaveAllMarksInput): Promise<void> {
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

  const invalid = input.marks.find((m) => !m.absent && m.obtained > max);
  if (invalid) {
    throw new AppError(
      `Marks obtained (${invalid.obtained}) cannot exceed max marks (${max}).`,
      HttpStatus.BAD_REQUEST
    );
  }

  const operations = input.marks.map((mark) => ({
    updateOne: {
      filter: {
        examType: input.examType,
        class_id: input.classId,
        subject_id: input.subjectId,
        student_id: mark.studentId,
      },
      update: {
        $set: { obtained: mark.absent ? 0 : mark.obtained, absent: mark.absent, max },
      },
      upsert: true,
    },
  }));

  if (operations.length > 0) {
    await MarksModel.bulkWrite(operations, { ordered: false });
  }
}
