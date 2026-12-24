import { ListStudentsParams } from "./types.student";

export const studentKeys = {
  all: (sessionId: string) => ["students", sessionId] as const,
  list: (sessionId: string, params?: ListStudentsParams) =>
    [...studentKeys.all(sessionId), "list", params || {}] as const,
  search: (sessionId: string, query: string, classId?: string) =>
    [...studentKeys.all(sessionId), "search", { query, classId }] as const,
  detail: (sessionId: string, id: string) =>
    [...studentKeys.all(sessionId), "detail", id] as const,
};
