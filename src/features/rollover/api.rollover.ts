import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import {
  CopyClassesInput,
  CopyClassesResult,
  RolloverPreviewResult,
  PromotionCandidateStudent,
  PromoteStudentsInput,
  PromoteStudentsResult,
} from "./types.rollover";

export async function getRolloverPreview(
  sourceSessionId: string,
  targetSessionId: string
): Promise<ApiSuccess<RolloverPreviewResult>> {
  return api.get("/rollover/preview", {
    params: { sourceSessionId, targetSessionId },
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
