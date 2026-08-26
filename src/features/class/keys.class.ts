export const classKeys = {
  all: (sessionId: string) => ["classes", sessionId] as const,
  list: (sessionId: string) => [...classKeys.all(sessionId), "list"] as const,
  populated: (sessionId: string) => [...classKeys.all(sessionId), "populated"] as const,
};
