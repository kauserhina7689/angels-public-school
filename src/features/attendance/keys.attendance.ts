export const attendanceKeys = {
  all: (sessionId: string) => ["attendance", sessionId] as const,
  day: (sessionId: string, date?: string) => [...attendanceKeys.all(sessionId), "day", date ?? "today"] as const,
  month: (sessionId: string, date?: string) =>
    [...attendanceKeys.all(sessionId), "month", date ?? "current"] as const,
};
