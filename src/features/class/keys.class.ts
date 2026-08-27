export const classKeys = {
  version: "v2",
  all: (sessionId: string) => ["classes", sessionId, classKeys.version] as const,
  list: (sessionId: string) => [...classKeys.all(sessionId), "list"] as const,
  populated: (sessionId: string) => [...classKeys.all(sessionId), "populated"] as const,
};
