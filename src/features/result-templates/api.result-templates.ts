import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import {
  CreateResultTemplatePayload,
  ResultTemplateDTO,
  ResultTemplateWithClasses,
  UpdateResultTemplatePayload,
} from "./types.result-templates";

export async function listResultTemplates(): Promise<ApiSuccess<ResultTemplateWithClasses[]>> {
  return api.get("/result-templates");
}

export async function createResultTemplate(
  payload: CreateResultTemplatePayload
): Promise<ApiSuccess<ResultTemplateDTO>> {
  return api.post("/result-templates", payload);
}

export async function updateResultTemplate(
  id: string,
  payload: UpdateResultTemplatePayload
): Promise<ApiSuccess<ResultTemplateDTO>> {
  return api.patch(`/result-templates/${id}`, payload);
}

export async function deleteResultTemplate(id: string): Promise<ApiSuccess<null>> {
  return api.delete(`/result-templates/${id}`);
}

export async function assignTemplateClasses(
  id: string,
  classIds: string[]
): Promise<ApiSuccess<{ assignedCount: number; unassignedCount: number }>> {
  return api.put(`/result-templates/${id}/classes`, { classIds });
}
