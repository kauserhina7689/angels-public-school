export const assignmentKeys = {
  all: (sessionId: string) => ["assignments", sessionId] as const,
  list: (sessionId: string) => [...assignmentKeys.all(sessionId), "list"] as const,
};
