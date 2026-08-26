export const resultKeys = {
  all: (sessionId: string) => ["results", sessionId] as const,
  tabulation: (sessionId: string, classId: string) => [...resultKeys.all(sessionId), "tabulation", classId] as const,
};
