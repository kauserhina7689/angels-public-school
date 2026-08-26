export const marksKeys = {
  all: (sessionId: string) => ["marks", sessionId] as const,
  list: (sessionId: string, classId: string, subjectId: string, examType: string) =>
    [...marksKeys.all(sessionId), "list", classId, subjectId, examType] as const,
};
