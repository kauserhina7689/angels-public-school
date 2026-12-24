import { ResultTemplateDTO } from "@/config/exams.config";
import { StudentResultRow } from "./types.result";

export function calculatePercentage(
  student: StudentResultRow,
  template?: ResultTemplateDTO | null
): number {
  const excludeGrades = template?.rules?.excludeGradeSubjectsFromTotal ?? true;
  const includedKeys = template?.exams?.length
    ? new Set(template.exams.filter((e) => e.includeInTotal !== false).map((e) => e.key))
    : null;

  let obtained = 0;
  let max = 0;
  Object.values(student.subjectMarks).forEach((subject) => {
    if (excludeGrades && subject.evaluationType === "grade") {
      return;
    }
    Object.entries(subject.exam).forEach(([examKey, exam]) => {
      if (includedKeys && !includedKeys.has(examKey)) return;
      obtained += exam.obtained;
      max += exam.max;
    });
  });
  return max > 0 ? (obtained / max) * 100 : 0;
}

export type RankedStudent = StudentResultRow & { percentage: number; rank: number };

export function rankStudents(
  students: StudentResultRow[],
  template?: ResultTemplateDTO | null
): RankedStudent[] {
  let rank = 1;
  return students
    .map((student) => ({ ...student, percentage: calculatePercentage(student, template) }))
    .sort((a, b) => b.percentage - a.percentage)
    .map((student, index, arr) => {
      if (index > 0 && student.percentage < arr[index - 1].percentage) {
        rank = index + 1;
      }
      return { ...student, rank };
    });
}
