import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import { SessionSummary } from "./types.session";
import { SessionFormValues } from "./schema.session";

export async function listSessions(): Promise<ApiSuccess<SessionSummary[]>> {
  return api.get("/sessions");
}

export async function createSession(
  data: Omit<SessionFormValues, "_id">
): Promise<ApiSuccess<SessionSummary>> {
  return api.post("/sessions", data);
}

export async function updateSession(
  id: string,
  data: Omit<SessionFormValues, "_id">
): Promise<ApiSuccess<SessionSummary>> {
  return api.patch(`/sessions/${id}`, data);
}

export async function setCurrentSession(
  sessionId: string
): Promise<ApiSuccess<{ sessionId: string }>> {
  return api.post("/sessions/current", { sessionId });
}
