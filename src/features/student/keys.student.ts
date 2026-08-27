export const studentKeys = {
  all: (sessionId: string) => ["students", sessionId] as const,
  list: (sessionId: string) => [...studentKeys.all(sessionId), "list"] as const,
  detail: (sessionId: string, id: string) => [...studentKeys.all(sessionId), "detail", id] as const,
};
