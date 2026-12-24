import mongoose from "mongoose";
import { ResultTemplateDTO } from "@/config/exams.config";
import { ResultTemplateModel } from "@/server/DB/models/ResultTemplate";
import { CreateResultTemplateInput } from "@/server/validators/result-template.validator";
import { AppError, HttpStatus } from "@/server/http/errors";
import { toResultTemplateDTO } from "./resolve-class-template.service";

export async function createResultTemplateService(
  sessionId: string,
  input: CreateResultTemplateInput
): Promise<ResultTemplateDTO> {
  const sessionObjId = new mongoose.Types.ObjectId(sessionId);

  let exams = input.exams;
  let columns = input.columns;
  let rules = input.rules;

  if (input.cloneFromId) {
    const source = await ResultTemplateModel.findById(input.cloneFromId).lean();
    if (!source) {
      throw new AppError("Source template to clone was not found.", HttpStatus.NOT_FOUND);
    }
    exams = source.exams.map((e, idx) => ({
      key: e.key,
      label: e.label,
      shortLabel: e.shortLabel,
      maxMarks: e.maxMarks,
      order: typeof e.order === "number" ? e.order : idx,
      includeInTotal: e.includeInTotal !== false,
      group: e.group,
    }));
    columns = { ...source.columns };
    rules = {
      excludeGradeSubjectsFromTotal: source.rules.excludeGradeSubjectsFromTotal,
      passPercentage: source.rules.passPercentage,
      gradingScale: source.rules.gradingScale.map((b) => ({ ...b })),
    };
  }

  const normalizedExams = (exams ?? []).map((e, idx) => ({
    key: e.key.trim(),
    label: e.label.trim(),
    shortLabel: e.shortLabel?.trim() || undefined,
    maxMarks: e.maxMarks,
    order: idx,
    includeInTotal: e.includeInTotal !== false,
    group: e.group?.trim() || undefined,
  }));

  if (input.isDefault) {
    await ResultTemplateModel.updateMany({ session: sessionObjId }, { $set: { isDefault: false } });
  }

  try {
    const created = await ResultTemplateModel.create({
      session: sessionObjId,
      name: input.name.trim(),
      code: input.code?.trim() || undefined,
      isDefault: Boolean(input.isDefault),
      exams: normalizedExams,
      columns,
      rules,
    });
    return toResultTemplateDTO(created);
  } catch (err: unknown) {
    if (err && typeof err === "object" && "code" in err && (err as { code?: number }).code === 11000) {
      throw new AppError(
        `A result template named "${input.name.trim()}" already exists in this session.`,
        HttpStatus.CONFLICT
      );
    }
    throw err;
  }
}
