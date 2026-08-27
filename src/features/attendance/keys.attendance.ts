export const attendanceKeys = {
  all: (sessionId: string) => ["attendance", sessionId] as const,
  day: (sessionId: string, date?: string, classId?: string) =>
    [...attendanceKeys.all(sessionId), "day", date ?? "today", classId ?? "all"] as const,
  month: (sessionId: string, date?: string, classId?: string) =>
    [...attendanceKeys.all(sessionId), "month", date ?? "current", classId ?? "all"] as const,
};
