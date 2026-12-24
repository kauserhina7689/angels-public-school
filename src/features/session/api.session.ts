import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import { SessionSummary } from "./types.session";
import { SessionFormValues } from "./schema.session";

export interface SessionDeleteCounts {
  classes: number;
  enrollments: number;
  marks: number;
  attendance: number;
  feeStructures: number;
  feePayments: number;
  feeCustomizations: number;
  holidays: number;
  assignments: number;
  resultTemplates: number;
  rolloverJobs: number;
  rolloverDrafts: number;
}

export interface SessionDeletePreview {
  session: { _id: string; name: string };
  isLastSession: boolean;
  counts: SessionDeleteCounts;
}

export interface DeleteSessionCascadeResult {
  deletedSessionId: string;
  deletedSessionName: string;
  nextSessionId: string | null;
  counts: SessionDeleteCounts;
}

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

export async function getSessionDeletePreview(
  id: string
): Promise<ApiSuccess<SessionDeletePreview>> {
  return api.get(`/sessions/${id}/delete-preview`);
}

export async function deleteSessionCascade(
  id: string,
  confirmName: string
): Promise<ApiSuccess<DeleteSessionCascadeResult>> {
  return api.delete(`/sessions/${id}`, { data: { confirmName } });
}
