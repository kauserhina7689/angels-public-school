import mongoose from "mongoose";
import { ResultTemplateDTO } from "@/config/exams.config";
import { ResultTemplateModel } from "@/server/DB/models/ResultTemplate";
import { ClassModel } from "@/server/DB/models/Class";
import { MarksModel } from "@/server/DB/models/marks";
import { UpdateResultTemplateInput } from "@/server/validators/result-template.validator";
import { AppError, HttpStatus } from "@/server/http/errors";
import { toResultTemplateDTO } from "./resolve-class-template.service";

export async function updateResultTemplateService(
  sessionId: string,
  templateId: string,
  input: UpdateResultTemplateInput
): Promise<ResultTemplateDTO> {
  if (!mongoose.Types.ObjectId.isValid(templateId)) {
    throw new AppError("Invalid template id.", HttpStatus.BAD_REQUEST);
  }

  const sessionObjId = new mongoose.Types.ObjectId(sessionId);
  const existing = await ResultTemplateModel.findOne({ _id: templateId, session: sessionObjId });
  if (!existing) {
    throw new AppError("Result template not found in this session.", HttpStatus.NOT_FOUND);
  }

  if (input.exams) {
    const linkedClasses = await ClassModel.find({
      session: sessionObjId,
      resultTemplateId: existing._id,
    })
      .select("_id class_name subjects")
      .lean();

    const linkedClassIds = linkedClasses.map((c) => c._id);

    if (linkedClassIds.length > 0) {
      const nextKeys = new Set(input.exams.map((e) => e.key.trim()));

      // Guardrail 1: Block removing exam keys that already have Marks recorded
      for (const oldExam of existing.exams) {
        if (!nextKeys.has(oldExam.key)) {
          const hasMarks = await MarksModel.exists({
            class_id: { $in: linkedClassIds },
            examType: oldExam.key,
          });
          if (hasMarks) {
            throw new AppError(
              `Cannot remove exam "${oldExam.label}" because marks have already been recorded for it.`,
              HttpStatus.BAD_REQUEST
            );
          }
        }
      }

      // Guardrail 2: Block lowering default maxMarks below existing obtained marks (for subjects without override)
      const oldByKey = new Map(existing.exams.map((e) => [e.key, e]));
      for (const nextExam of input.exams) {
        const oldExam = oldByKey.get(nextExam.key.trim());
        if (!oldExam || nextExam.maxMarks >= oldExam.maxMarks) continue;

        for (const cls of linkedClasses) {
          for (const sub of cls.subjects || []) {
            if (!sub._id) continue;
            const overrides = sub.examMaxMarks as unknown as Record<string, number> | Map<string, number> | undefined;
            const hasOverride =
              overrides instanceof Map
                ? overrides.has(nextExam.key)
                : Boolean(overrides && typeof overrides[nextExam.key] === "number");
            if (hasOverride) continue;

            const conflict = await MarksModel.exists({
              class_id: cls._id,
              subject_id: sub._id.toString(),
              examType: nextExam.key,
              absent: false,
              obtained: { $gt: nextExam.maxMarks },
            });
            if (conflict) {
              throw new AppError(
                `Cannot lower max marks of "${nextExam.label}" to ${nextExam.maxMarks}: ${cls.class_name} (${sub.name}) has recorded marks above ${nextExam.maxMarks}.`,
                HttpStatus.BAD_REQUEST
              );
            }
          }
        }
      }
    }

    existing.exams = input.exams.map((e, idx) => ({
      key: e.key.trim(),
      label: e.label.trim(),
      shortLabel: e.shortLabel?.trim() || undefined,
      maxMarks: e.maxMarks,
      order: idx,
      includeInTotal: e.includeInTotal !== false,
      group: e.group?.trim() || undefined,
    }));
  }

  if (input.name !== undefined) {
    existing.name = input.name.trim();
  }
  if (input.columns) {
    existing.columns = { ...existing.columns, ...input.columns };
  }
  if (input.rules) {
    existing.rules = {
      ...existing.rules,
      ...input.rules,
      gradingScale: input.rules.gradingScale.map((b) => ({ ...b })),
    };
  }
  if (input.isDefault !== undefined) {
    if (input.isDefault) {
      await ResultTemplateModel.updateMany(
        { session: sessionObjId, _id: { $ne: existing._id } },
        { $set: { isDefault: false } }
      );
    }
    existing.isDefault = input.isDefault;
  }

  try {
    await existing.save();
    return toResultTemplateDTO(existing);
  } catch (err: unknown) {
    if (err && typeof err === "object" && "code" in err && (err as { code?: number }).code === 11000) {
      throw new AppError(
        `A result template named "${existing.name}" already exists in this session.`,
        HttpStatus.CONFLICT
      );
    }
    throw err;
  }
}
