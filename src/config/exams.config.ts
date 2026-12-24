export const CLASS_CATEGORIES = {
  PRE_PRIMARY: "PrePrimary",
  STANDARD: "Standard",
} as const;

export type ClassCategory = typeof CLASS_CATEGORIES[keyof typeof CLASS_CATEGORIES];

export interface GradingScaleBand {
  min: number;
  max: number;
  grade: string;
}

export interface ResultTemplateExam {
  key: string;
  label: string;
  shortLabel?: string;
  maxMarks: number;
  order: number;
  includeInTotal: boolean;
  group?: string;
}

export interface ResultTemplateColumns {
  showMaxMarksPerExam: boolean;
  showSubjectTotal: boolean;
  showSubjectGrade: boolean;
  showGroupSubtotals: boolean;
  showExamTotalsRow: boolean;
  showExamPercentageRow: boolean;
  showAttendance: boolean;
  showPosition: boolean;
  showRemarks: boolean;
}

export interface ResultTemplateRules {
  excludeGradeSubjectsFromTotal: boolean;
  passPercentage: number;
  gradingScale: GradingScaleBand[];
}

export interface ResultTemplateDTO {
  _id: string;
  session: string;
  name: string;
  code?: string;
  isDefault: boolean;
  exams: ResultTemplateExam[];
  columns: ResultTemplateColumns;
  rules: ResultTemplateRules;
}

export const GRADING_SCALE: GradingScaleBand[] = [
  { min: 91, max: 100, grade: "A1" },
  { min: 81, max: 90, grade: "A2" },
  { min: 71, max: 80, grade: "B1" },
  { min: 61, max: 70, grade: "B2" },
  { min: 51, max: 60, grade: "C1" },
  { min: 41, max: 50, grade: "C2" },
  { min: 33, max: 40, grade: "D" },
  { min: 0, max: 32, grade: "E" },
];

export const DEFAULT_RESULT_COLUMNS: ResultTemplateColumns = {
  showMaxMarksPerExam: true,
  showSubjectTotal: true,
  showSubjectGrade: false,
  showGroupSubtotals: false,
  showExamTotalsRow: true,
  showExamPercentageRow: true,
  showAttendance: true,
  showPosition: true,
  showRemarks: true,
};

export const DEFAULT_RESULT_RULES: ResultTemplateRules = {
  excludeGradeSubjectsFromTotal: true,
  passPercentage: 33,
  gradingScale: GRADING_SCALE,
};

export const LEGACY_PRE_PRIMARY_EXAMS: ResultTemplateExam[] = [
  { key: "term1", label: "Quarterly", shortLabel: "Qtr", maxMarks: 50, order: 0, includeInTotal: true },
  { key: "term2", label: "Half Yearly", shortLabel: "HY", maxMarks: 50, order: 1, includeInTotal: true },
  { key: "term3", label: "Annual", shortLabel: "Ann", maxMarks: 50, order: 2, includeInTotal: true },
];

export const LEGACY_STANDARD_EXAMS: ResultTemplateExam[] = [
  { key: "unitTest1", label: "Unit Test 1", shortLabel: "UT-1", maxMarks: 30, order: 0, includeInTotal: true },
  { key: "halfYearlyExam", label: "Half Yearly", shortLabel: "HY", maxMarks: 70, order: 1, includeInTotal: true },
  { key: "unitTest2", label: "Unit Test 2", shortLabel: "UT-2", maxMarks: 30, order: 2, includeInTotal: true },
  { key: "annualFinal", label: "Annual Final", shortLabel: "Ann", maxMarks: 70, order: 3, includeInTotal: true },
];

export function getGradeFromPercentage(
  percentage: number,
  scale: GradingScaleBand[] = GRADING_SCALE
): string {
  const rounded = Math.round(percentage);
  const activeScale = scale && scale.length > 0 ? scale : GRADING_SCALE;
  const band = activeScale.find((s) => rounded >= s.min && rounded <= s.max);
  if (band) return band.grade;
  const lowest = [...activeScale].sort((a, b) => a.min - b.min)[0];
  return lowest ? lowest.grade : "E";
}

export function getSortedTemplateExams(
  template?: Pick<ResultTemplateDTO, "exams"> | null
): ResultTemplateExam[] {
  if (!template?.exams?.length) return [];
  return [...template.exams].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function resolveSubjectExamMaxMarks(
  template: Pick<ResultTemplateDTO, "exams"> | null | undefined,
  subject: { examMaxMarks?: Record<string, number> | Map<string, number> | null } | null | undefined,
  examKey: string
): number {
  const overrides = subject?.examMaxMarks;
  if (overrides) {
    if (overrides instanceof Map) {
      const val = overrides.get(examKey);
      if (typeof val === "number" && Number.isFinite(val) && val >= 0) return val;
    } else if (typeof overrides === "object") {
      const val = (overrides as Record<string, unknown>)[examKey];
      if (typeof val === "number" && Number.isFinite(val) && val >= 0) return val;
    }
  }
  const exam = template?.exams?.find((e) => e.key === examKey);
  return exam?.maxMarks ?? 100;
}

export interface ExamGroupSegment {
  group: string | null;
  exams: ResultTemplateExam[];
}

export function buildExamGroups(exams: ResultTemplateExam[]): {
  hasGroups: boolean;
  segments: ExamGroupSegment[];
} {
  const hasGroups = exams.some((e) => Boolean(e.group && e.group.trim().length > 0));
  if (!hasGroups) {
    return {
      hasGroups: false,
      segments: exams.map((e) => ({ group: null, exams: [e] })),
    };
  }

  const segments: ExamGroupSegment[] = [];
  for (const exam of exams) {
    const groupName = exam.group?.trim() || null;
    const prev = segments[segments.length - 1];
    if (groupName && prev && prev.group === groupName) {
      prev.exams.push(exam);
    } else {
      segments.push({ group: groupName, exams: [exam] });
    }
  }

  return { hasGroups: true, segments };
}

export function buildLegacyTemplateDTO(
  sessionId: string,
  category?: string
): ResultTemplateDTO {
  const isPrePrimary = category === CLASS_CATEGORIES.PRE_PRIMARY;
  return {
    _id: isPrePrimary ? "legacy-pre-primary" : "legacy-standard",
    session: sessionId,
    name: isPrePrimary ? "Pre-Primary Format" : "Standard Format",
    code: isPrePrimary ? "pre_primary" : "standard",
    isDefault: !isPrePrimary,
    exams: isPrePrimary
      ? LEGACY_PRE_PRIMARY_EXAMS.map((e) => ({ ...e }))
      : LEGACY_STANDARD_EXAMS.map((e) => ({ ...e })),
    columns: { ...DEFAULT_RESULT_COLUMNS },
    rules: {
      ...DEFAULT_RESULT_RULES,
      gradingScale: GRADING_SCALE.map((b) => ({ ...b })),
    },
  };
}

export function slugifyExamKey(label: string): string {
  const cleaned = label
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned || "exam";
}

export const EXAMS_CONFIG = {
  [CLASS_CATEGORIES.PRE_PRIMARY]: {
    excludeGradeSubjectsFromTotal: true,
    exams: {
      term1: { label: "Quarterly", maxMarks: 50 },
      term2: { label: "Half Yearly", maxMarks: 50 },
      term3: { label: "Annual", maxMarks: 50 },
    },
  },
  [CLASS_CATEGORIES.STANDARD]: {
    excludeGradeSubjectsFromTotal: true,
    exams: {
      unitTest1: { label: "Unit Test 1", maxMarks: 30 },
      halfYearlyExam: { label: "Half Yearly", maxMarks: 70 },
      unitTest2: { label: "Unit Test 2", maxMarks: 30 },
      annualFinal: { label: "Annual Final", maxMarks: 70 },
    },
  },
};

export function getExamsForCategory(category?: string) {
  if (category === CLASS_CATEGORIES.PRE_PRIMARY) {
    return EXAMS_CONFIG[CLASS_CATEGORIES.PRE_PRIMARY].exams;
  }
  return EXAMS_CONFIG[CLASS_CATEGORIES.STANDARD].exams;
}

export function isExamValidForCategory(examType: string, category?: string): boolean {
  return Object.prototype.hasOwnProperty.call(getExamsForCategory(category), examType);
}

export function getAllExamTypes(): string[] {
  return [
    ...Object.keys(EXAMS_CONFIG[CLASS_CATEGORIES.PRE_PRIMARY].exams),
    ...Object.keys(EXAMS_CONFIG[CLASS_CATEGORIES.STANDARD].exams),
  ];
}

export function getExamMaxMarks(examType: string, category?: string): number {
  const exams = getExamsForCategory(category) as Record<string, { label: string; maxMarks: number }>;
  return exams[examType]?.maxMarks ?? 100; // fallback
}

export function getExamLabel(examType: string, category?: string): string {
  const exams = getExamsForCategory(category) as Record<string, { label: string; maxMarks: number }>;
  return exams[examType]?.label ?? examType;
}
