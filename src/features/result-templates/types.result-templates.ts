import type {
  ResultTemplateDTO,
  ResultTemplateExam,
  ResultTemplateColumns,
  ResultTemplateRules,
  GradingScaleBand,
} from "@/config/exams.config";

export type {
  ResultTemplateDTO,
  ResultTemplateExam,
  ResultTemplateColumns,
  ResultTemplateRules,
  GradingScaleBand,
};

export interface ResultTemplateWithClasses extends ResultTemplateDTO {
  linkedClasses: { _id: string; class_name: string }[];
}

export interface CreateResultTemplatePayload {
  cloneFromId?: string;
  name: string;
  isDefault: boolean;
  exams?: ResultTemplateExam[];
  columns?: ResultTemplateColumns;
  rules?: ResultTemplateRules;
}

export interface UpdateResultTemplatePayload {
  name?: string;
  isDefault?: boolean;
  exams?: ResultTemplateExam[];
  columns?: ResultTemplateColumns;
  rules?: ResultTemplateRules;
}
