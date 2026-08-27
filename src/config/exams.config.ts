export const CLASS_CATEGORIES = {
  PRE_PRIMARY: "PrePrimary",
  STANDARD: "Standard",
} as const;

export type ClassCategory = typeof CLASS_CATEGORIES[keyof typeof CLASS_CATEGORIES];

export const GRADING_SCALE = [
  { min: 91, max: 100, grade: "A1" },
  { min: 81, max: 90, grade: "A2" },
  { min: 71, max: 80, grade: "B1" },
  { min: 61, max: 70, grade: "B2" },
  { min: 51, max: 60, grade: "C1" },
  { min: 41, max: 50, grade: "C2" },
  { min: 33, max: 40, grade: "D" },
  { min: 0, max: 32, grade: "E" },
];

export function getGradeFromPercentage(percentage: number): string {
  const rounded = Math.round(percentage);
  const scale = GRADING_SCALE.find((s) => rounded >= s.min && rounded <= s.max);
  return scale ? scale.grade : "E";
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
      quarterly: { label: "Quarterly Exam", maxMarks: 50 },
      halfYearly: { label: "Half Yearly", maxMarks: 100 },
      annual: { label: "Annual Exam", maxMarks: 100 },
      // Legacy exams retained to prevent breaking old records
      unitTest1: { label: "Unit Test 1 (Legacy)", maxMarks: 30 },
      unitTest2: { label: "Unit Test 2 (Legacy)", maxMarks: 30 },
      halfYearlyExam: { label: "Half Yearly (Legacy)", maxMarks: 70 },
      annualFinal: { label: "Annual Final (Legacy)", maxMarks: 70 },
    },
  },
};

export function getExamsForCategory(category?: string) {
  if (category === CLASS_CATEGORIES.PRE_PRIMARY) {
    return EXAMS_CONFIG[CLASS_CATEGORIES.PRE_PRIMARY].exams;
  }
  return EXAMS_CONFIG[CLASS_CATEGORIES.STANDARD].exams;
}

export function getAllExamTypes(): string[] {
  return [
    ...Object.keys(EXAMS_CONFIG[CLASS_CATEGORIES.PRE_PRIMARY].exams),
    ...Object.keys(EXAMS_CONFIG[CLASS_CATEGORIES.STANDARD].exams),
  ];
}

export function getExamMaxMarks(examType: string): number {
  if (EXAMS_CONFIG[CLASS_CATEGORIES.PRE_PRIMARY].exams[examType as keyof typeof EXAMS_CONFIG['PrePrimary']['exams']]) {
    return EXAMS_CONFIG[CLASS_CATEGORIES.PRE_PRIMARY].exams[examType as keyof typeof EXAMS_CONFIG['PrePrimary']['exams']].maxMarks;
  }
  if (EXAMS_CONFIG[CLASS_CATEGORIES.STANDARD].exams[examType as keyof typeof EXAMS_CONFIG['Standard']['exams']]) {
    return EXAMS_CONFIG[CLASS_CATEGORIES.STANDARD].exams[examType as keyof typeof EXAMS_CONFIG['Standard']['exams']].maxMarks;
  }
  return 100; // fallback
}

export function getExamLabel(examType: string): string {
  if (EXAMS_CONFIG[CLASS_CATEGORIES.PRE_PRIMARY].exams[examType as keyof typeof EXAMS_CONFIG['PrePrimary']['exams']]) {
    return EXAMS_CONFIG[CLASS_CATEGORIES.PRE_PRIMARY].exams[examType as keyof typeof EXAMS_CONFIG['PrePrimary']['exams']].label;
  }
  if (EXAMS_CONFIG[CLASS_CATEGORIES.STANDARD].exams[examType as keyof typeof EXAMS_CONFIG['Standard']['exams']]) {
    return EXAMS_CONFIG[CLASS_CATEGORIES.STANDARD].exams[examType as keyof typeof EXAMS_CONFIG['Standard']['exams']].label;
  }
  return examType;
}
