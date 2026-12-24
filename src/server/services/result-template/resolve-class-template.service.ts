import mongoose, { ClientSession, Types } from "mongoose";
import {
  buildLegacyTemplateDTO,
  CLASS_CATEGORIES,
  DEFAULT_RESULT_COLUMNS,
  DEFAULT_RESULT_RULES,
  GRADING_SCALE,
  LEGACY_PRE_PRIMARY_EXAMS,
  LEGACY_STANDARD_EXAMS,
  ResultTemplateDTO,
} from "@/config/exams.config";
import { ResultTemplateDocument, ResultTemplateModel } from "@/server/DB/models/ResultTemplate";

export function toResultTemplateDTO(doc: ResultTemplateDocument | (Record<string, unknown> & { _id: Types.ObjectId })): ResultTemplateDTO {
  const plain = doc as unknown as {
    _id: Types.ObjectId;
    session: Types.ObjectId | string;
    name: string;
    code?: string;
    isDefault?: boolean;
    exams?: ResultTemplateDTO["exams"];
    columns?: Partial<ResultTemplateDTO["columns"]>;
    rules?: Partial<ResultTemplateDTO["rules"]>;
  };

  return {
    _id: plain._id.toString(),
    session: plain.session.toString(),
    name: plain.name,
    code: plain.code || undefined,
    isDefault: Boolean(plain.isDefault),
    exams: (plain.exams ?? [])
      .map((e, idx) => ({
        key: e.key,
        label: e.label,
        shortLabel: e.shortLabel || undefined,
        maxMarks: e.maxMarks,
        order: typeof e.order === "number" ? e.order : idx,
        includeInTotal: e.includeInTotal !== false,
        group: e.group || undefined,
      }))
      .sort((a, b) => a.order - b.order),
    columns: { ...DEFAULT_RESULT_COLUMNS, ...(plain.columns ?? {}) },
    rules: {
      excludeGradeSubjectsFromTotal:
        plain.rules?.excludeGradeSubjectsFromTotal ?? DEFAULT_RESULT_RULES.excludeGradeSubjectsFromTotal,
      passPercentage: plain.rules?.passPercentage ?? DEFAULT_RESULT_RULES.passPercentage,
      gradingScale:
        plain.rules?.gradingScale && plain.rules.gradingScale.length > 0
          ? plain.rules.gradingScale.map((b) => ({ min: b.min, max: b.max, grade: b.grade }))
          : GRADING_SCALE.map((b) => ({ ...b })),
    },
  };
}

/**
 * Idempotently ensures the session has default "Standard" and "Pre-Primary" templates.
 * Uses $setOnInsert so re-running never overwrites admin customizations.
 */
export async function ensureDefaultTemplatesForSession(
  sessionId: string | Types.ObjectId,
  dbSession?: ClientSession
): Promise<{ standard: ResultTemplateDTO; prePrimary: ResultTemplateDTO }> {
  const sessionObjId = new mongoose.Types.ObjectId(sessionId);

  const opts = dbSession ? { upsert: true, new: true, session: dbSession } : { upsert: true, new: true };

  const [standardDoc, prePrimaryDoc] = await Promise.all([
    ResultTemplateModel.findOneAndUpdate(
      { session: sessionObjId, code: "standard" },
      {
        $setOnInsert: {
          session: sessionObjId,
          code: "standard",
          name: "Standard Format",
          isDefault: true,
          exams: LEGACY_STANDARD_EXAMS.map((e) => ({ ...e })),
          columns: { ...DEFAULT_RESULT_COLUMNS },
          rules: {
            ...DEFAULT_RESULT_RULES,
            gradingScale: GRADING_SCALE.map((b) => ({ ...b })),
          },
        },
      },
      opts
    ).lean(),
    ResultTemplateModel.findOneAndUpdate(
      { session: sessionObjId, code: "pre_primary" },
      {
        $setOnInsert: {
          session: sessionObjId,
          code: "pre_primary",
          name: "Pre-Primary Format",
          isDefault: false,
          exams: LEGACY_PRE_PRIMARY_EXAMS.map((e) => ({ ...e })),
          columns: { ...DEFAULT_RESULT_COLUMNS },
          rules: {
            ...DEFAULT_RESULT_RULES,
            gradingScale: GRADING_SCALE.map((b) => ({ ...b })),
          },
        },
      },
      opts
    ).lean(),
  ]);

  return {
    standard: toResultTemplateDTO(standardDoc as unknown as Record<string, unknown> & { _id: Types.ObjectId }),
    prePrimary: toResultTemplateDTO(prePrimaryDoc as unknown as Record<string, unknown> & { _id: Types.ObjectId }),
  };
}

/**
 * Resolves the effective ResultTemplate for a class.
 * Order: cls.resultTemplateId -> session template matching cls.category code -> session default -> legacy in-memory fallback.
 */
export async function resolveClassResultTemplate(cls: {
  session: Types.ObjectId | string;
  category?: string;
  resultTemplateId?: Types.ObjectId | string | null;
}): Promise<ResultTemplateDTO> {
  const sessionIdStr = cls.session.toString();

  if (cls.resultTemplateId && mongoose.Types.ObjectId.isValid(cls.resultTemplateId.toString())) {
    const linked = await ResultTemplateModel.findById(cls.resultTemplateId).lean();
    if (linked) {
      return toResultTemplateDTO(linked as unknown as Record<string, unknown> & { _id: Types.ObjectId });
    }
  }

  const sessionObjId = new mongoose.Types.ObjectId(sessionIdStr);
  const preferredCode = cls.category === CLASS_CATEGORIES.PRE_PRIMARY ? "pre_primary" : "standard";

  const byCode = await ResultTemplateModel.findOne({ session: sessionObjId, code: preferredCode }).lean();
  if (byCode) {
    return toResultTemplateDTO(byCode as unknown as Record<string, unknown> & { _id: Types.ObjectId });
  }

  const defaultDoc = await ResultTemplateModel.findOne({ session: sessionObjId, isDefault: true }).lean();
  if (defaultDoc) {
    return toResultTemplateDTO(defaultDoc as unknown as Record<string, unknown> & { _id: Types.ObjectId });
  }

  return buildLegacyTemplateDTO(sessionIdStr, cls.category);
}
