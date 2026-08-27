import { EXAMS_CONFIG, CLASS_CATEGORIES } from "@/config/exams.config";
import { StudentResultRow } from "./types.result";

export function calculatePercentage(student: StudentResultRow, classCategory: string = CLASS_CATEGORIES.STANDARD): number {
  const config = EXAMS_CONFIG[classCategory as keyof typeof EXAMS_CONFIG] || EXAMS_CONFIG[CLASS_CATEGORIES.STANDARD];
  const excludeGrades = config.excludeGradeSubjectsFromTotal;

  let obtained = 0;
  let max = 0;
  Object.values(student.subjectMarks).forEach((subject) => {
    if (excludeGrades && subject.evaluationType === "grade") {
      return; // Skip grade subjects in percentage calculation
    }
    Object.values(subject.exam).forEach((exam) => {
      obtained += exam.obtained;
      max += exam.max;
    });
  });
  return max > 0 ? (obtained / max) * 100 : 0;
}

export type RankedStudent = StudentResultRow & { percentage: number; rank: number };

export function rankStudents(students: StudentResultRow[], classCategory?: string): RankedStudent[] {
  let rank = 1;
  return students
    .map((student) => ({ ...student, percentage: calculatePercentage(student, classCategory) }))
    .sort((a, b) => b.percentage - a.percentage)
    .map((student, index, arr) => {
      if (index > 0 && student.percentage < arr[index - 1].percentage) {
        rank = index + 1;
      }
      return { ...student, rank };
    });
}
