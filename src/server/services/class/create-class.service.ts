import mongoose from "mongoose";
import { ClassModel } from "@/server/DB/models/Class";
import { ResultTemplateModel } from "@/server/DB/models/ResultTemplate";
import { ClassInput } from "@/server/validators/class.validator";
import { AppError, HttpStatus } from "@/server/http/errors";
import { CLASS_CATEGORIES } from "@/config/exams.config";

function sanitizeExamMaxMarks(raw?: Record<string, number>): Map<string, number> | undefined {
  if (!raw) return undefined;
  const entries = Object.entries(raw).filter(
    ([, val]) => typeof val === "number" && Number.isFinite(val) && val >= 0
  );
  if (entries.length === 0) return undefined;
  return new Map(entries);
}

export async function createClassService(sessionId: string, input: ClassInput): Promise<void> {
  let resultTemplateId: mongoose.Types.ObjectId | undefined;

  if (input.resultTemplateId) {
    const template = await ResultTemplateModel.findOne({
      _id: input.resultTemplateId,
      session: sessionId,
    })
      .select("_id")
      .lean();
    if (!template) {
      throw new AppError("Selected result template does not exist in this session.", HttpStatus.BAD_REQUEST);
    }
    resultTemplateId = template._id as mongoose.Types.ObjectId;
  } else {
    const preferredCode = input.category === CLASS_CATEGORIES.PRE_PRIMARY ? "pre_primary" : "standard";
    const fallback =
      (await ResultTemplateModel.findOne({ session: sessionId, code: preferredCode }).select("_id").lean()) ||
      (await ResultTemplateModel.findOne({ session: sessionId, isDefault: true }).select("_id").lean());
    if (fallback) resultTemplateId = fallback._id as mongoose.Types.ObjectId;
  }

  await ClassModel.create({
    class_name: input.class_name,
    category: input.category,
    resultTemplateId,
    subjects: input.subjects.map((s) => ({
      name: s.name,
      evaluationType: s.evaluationType,
      isOptional: s.isOptional,
      examMaxMarks: sanitizeExamMaxMarks(s.examMaxMarks),
    })),
    teacherIds: input.teacherIds,
    session: sessionId,
  });
}
