import { StudentResultRow } from "./types.result";

export function calculatePercentage(student: StudentResultRow): number {
  let obtained = 0;
  let max = 0;
  Object.values(student.subjectMarks).forEach((subject) => {
    Object.values(subject.exam).forEach((exam) => {
      obtained += exam.obtained;
      max += exam.max;
    });
  });
  return max > 0 ? (obtained / max) * 100 : 0;
}

export type RankedStudent = StudentResultRow & { percentage: number; rank: number };

export function rankStudents(students: StudentResultRow[]): RankedStudent[] {
  let rank = 1;
  return students
    .map((student) => ({ ...student, percentage: calculatePercentage(student) }))
    .sort((a, b) => b.percentage - a.percentage)
    .map((student, index, arr) => {
      if (index > 0 && student.percentage < arr[index - 1].percentage) {
        rank = index + 1;
      }
      return { ...student, rank };
    });
}
