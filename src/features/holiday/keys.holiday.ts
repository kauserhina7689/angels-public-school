export const holidayKeys = {
  all: (sessionId: string) => ["holidays", sessionId] as const,
  list: (sessionId: string) => [...holidayKeys.all(sessionId), "list"] as const,
};
