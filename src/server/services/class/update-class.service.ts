import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { ResultTemplateModel } from "@/server/DB/models/ResultTemplate";
import { ClassInput } from "@/server/validators/class.validator";
import { AppError, HttpStatus } from "@/server/http/errors";

function sanitizeExamMaxMarks(raw?: Record<string, number>): Map<string, number> | undefined {
  if (!raw) return undefined;
  const entries = Object.entries(raw).filter(
    ([, val]) => typeof val === "number" && Number.isFinite(val) && val >= 0
  );
  if (entries.length === 0) return undefined;
  return new Map(entries);
}

export async function updateClassService(classId: string, input: ClassInput): Promise<void> {
  const existing = await ClassModel.findById(classId);
  if (!existing) {
    throw new AppError("Class not found", HttpStatus.NOT_FOUND);
  }

  let resultTemplateId = existing.resultTemplateId;
  if (input.resultTemplateId) {
    const template = await ResultTemplateModel.findOne({
      _id: input.resultTemplateId,
      session: existing.session,
    })
      .select("_id")
      .lean();
    if (!template) {
      throw new AppError("Selected result template does not exist in this session.", HttpStatus.BAD_REQUEST);
    }
    resultTemplateId = template._id as mongoose.Types.ObjectId;
  } else if (input.resultTemplateId === "") {
    resultTemplateId = undefined;
  }

  existing.class_name = input.class_name;
  existing.category = input.category;
  existing.resultTemplateId = resultTemplateId;
  existing.teacherIds = input.teacherIds.map((id) => new mongoose.Types.ObjectId(id));

  const newSubjects = input.subjects.filter((s) => !mongoose.Types.ObjectId.isValid(s._id));
  const oldSubjects = input.subjects
    .filter((s) => mongoose.Types.ObjectId.isValid(s._id))
    .map((s) => ({
      name: s.name,
      evaluationType: s.evaluationType,
      isOptional: s.isOptional,
      examMaxMarks: sanitizeExamMaxMarks(s.examMaxMarks),
      _id: new mongoose.Types.ObjectId(s._id),
    }));

  existing.subjects = oldSubjects as typeof existing.subjects;
  newSubjects.forEach((s) =>
    existing.subjects.push({
      name: s.name,
      evaluationType: s.evaluationType,
      isOptional: s.isOptional,
      examMaxMarks: sanitizeExamMaxMarks(s.examMaxMarks),
    })
  );

  await existing.save();
}
