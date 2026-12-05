/* eslint-disable */
// @ts-nocheck
import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import {
  CopyClassesInput,
  CopyClassesResult,
  RolloverPreviewResult,
  PromotionCandidateStudent,
  PromoteStudentsInput,
  PromoteStudentsResult,
  TargetClassRosterResult,
} from "./types.rollover";

export async function getRolloverPreview(
  sourceSessionId: string,
  targetSessionId: string
): Promise<ApiSuccess<RolloverPreviewResult>> {
  return api.get("/rollover/preview", {
    params: { sourceSessionId, targetSessionId },
  });
}

export async function getTargetClassRoster(
  targetSessionId: string,
  targetClassId: string
): Promise<ApiSuccess<TargetClassRosterResult>> {
  return api.get("/rollover/target-roster", {
    params: { targetSessionId, targetClassId },
  });
}

export async function copyClasses(
  data: CopyClassesInput
): Promise<ApiSuccess<CopyClassesResult>> {
  return api.post("/rollover/classes", data);
}

export async function listStudentsForPromotion(
  sourceSessionId: string,
  sourceClassId: string,
  targetSessionId?: string
): Promise<ApiSuccess<PromotionCandidateStudent[]>> {
  return api.get("/rollover/students", {
    params: { sourceSessionId, sourceClassId, targetSessionId },
  });
}

export async function promoteStudents(
  data: PromoteStudentsInput
): Promise<ApiSuccess<PromoteStudentsResult>> {
  return api.post("/rollover/promote", data);
}

export async function getActiveRolloverJob(): Promise<ApiSuccess<any>> {
  return api.get("/rollover/job");
}

export async function startRolloverJob(input: { sourceSessionId: string; targetSessionId: string }): Promise<ApiSuccess<any>> {
  return api.post("/rollover/job", input);
}

export async function updateRolloverJobStatus(input: {
  jobId: string;
  status?: string;
  sourceClassId?: string;
  targetClassId?: string | null;
}): Promise<ApiSuccess<any>> {
  return api.put("/rollover/job", input);
}

export async function cancelRolloverJob(jobId: string): Promise<ApiSuccess<any>> {
  return api.delete(`/rollover/job?jobId=${jobId}`);
}

export async function getRolloverDrafts(jobId: string, sourceClassId: string): Promise<ApiSuccess<any>> {
  return api.get(`/rollover/drafts?jobId=${jobId}&sourceClassId=${sourceClassId}`);
}

export async function saveRolloverDrafts(input: { jobId: string; sourceClassId: string; drafts: any[] }): Promise<ApiSuccess<any>> {
  return api.put("/rollover/drafts", input);
}

export async function executeRolloverJob(input: { jobId: string }): Promise<ApiSuccess<any>> {
  return api.post("/rollover/execute", input);
}
