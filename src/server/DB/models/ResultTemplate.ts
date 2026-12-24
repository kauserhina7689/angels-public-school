import { Document, Model, Schema, Types, model, models } from "mongoose";
import {
  DEFAULT_RESULT_COLUMNS,
  DEFAULT_RESULT_RULES,
  GRADING_SCALE,
  GradingScaleBand,
  ResultTemplateColumns,
  ResultTemplateExam,
  ResultTemplateRules,
} from "@/config/exams.config";

export interface ResultTemplateDocument extends Document {
  session: Types.ObjectId;
  name: string;
  code?: string;
  isDefault: boolean;
  exams: ResultTemplateExam[];
  columns: ResultTemplateColumns;
  rules: ResultTemplateRules;
  createdAt?: Date;
  updatedAt?: Date;
}

const ExamItemSchema = new Schema<ResultTemplateExam>(
  {
    key: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
    shortLabel: { type: String, trim: true },
    maxMarks: { type: Number, required: true, min: 1 },
    order: { type: Number, required: true, default: 0 },
    includeInTotal: { type: Boolean, default: true },
    group: { type: String, trim: true },
  },
  { _id: false }
);

const GradingBandSchema = new Schema<GradingScaleBand>(
  {
    min: { type: Number, required: true },
    max: { type: Number, required: true },
    grade: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const ResultTemplateSchema = new Schema<ResultTemplateDocument>(
  {
    session: {
      type: Schema.Types.ObjectId,
      ref: "Session",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    code: {
      type: String,
      trim: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    exams: {
      type: [ExamItemSchema],
      required: true,
      validate: {
        validator: (arr: ResultTemplateExam[]) => Array.isArray(arr) && arr.length > 0,
        message: "Template must include at least one exam.",
      },
    },
    columns: {
      showMaxMarksPerExam: { type: Boolean, default: DEFAULT_RESULT_COLUMNS.showMaxMarksPerExam },
      showSubjectTotal: { type: Boolean, default: DEFAULT_RESULT_COLUMNS.showSubjectTotal },
      showSubjectGrade: { type: Boolean, default: DEFAULT_RESULT_COLUMNS.showSubjectGrade },
      showGroupSubtotals: { type: Boolean, default: DEFAULT_RESULT_COLUMNS.showGroupSubtotals },
      showExamTotalsRow: { type: Boolean, default: DEFAULT_RESULT_COLUMNS.showExamTotalsRow },
      showExamPercentageRow: { type: Boolean, default: DEFAULT_RESULT_COLUMNS.showExamPercentageRow },
      showAttendance: { type: Boolean, default: DEFAULT_RESULT_COLUMNS.showAttendance },
      showPosition: { type: Boolean, default: DEFAULT_RESULT_COLUMNS.showPosition },
      showRemarks: { type: Boolean, default: DEFAULT_RESULT_COLUMNS.showRemarks },
    },
    rules: {
      excludeGradeSubjectsFromTotal: {
        type: Boolean,
        default: DEFAULT_RESULT_RULES.excludeGradeSubjectsFromTotal,
      },
      passPercentage: {
        type: Number,
        default: DEFAULT_RESULT_RULES.passPercentage,
        min: 0,
        max: 100,
      },
      gradingScale: {
        type: [GradingBandSchema],
        default: () => GRADING_SCALE.map((b) => ({ ...b })),
      },
    },
  },
  { timestamps: true }
);

ResultTemplateSchema.index({ session: 1, name: 1 }, { unique: true });
ResultTemplateSchema.index({ session: 1, code: 1 }, { unique: true, sparse: true });
ResultTemplateSchema.index({ session: 1, isDefault: 1 });

export const ResultTemplateModel: Model<ResultTemplateDocument> =
  models?.ResultTemplate || model<ResultTemplateDocument>("ResultTemplate", ResultTemplateSchema);
