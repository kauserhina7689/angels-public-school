export const studentKeys = {
  all: (sessionId: string) => ["students", sessionId] as const,
  detail: (sessionId: string, id: string) => [...studentKeys.all(sessionId), "detail", id] as const,
};
