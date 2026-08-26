import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import { ClassSummary, PopulatedClass } from "./types.class";
import { ClassFormData } from "./schema.class";

export async function listClasses(): Promise<ApiSuccess<ClassSummary[]>> {
  return api.get("/classes");
}

export async function listPopulatedClasses(): Promise<ApiSuccess<PopulatedClass[]>> {
  return api.get("/classes/populated");
}

export async function createClass(
  data: Omit<ClassFormData, "_id">
): Promise<ApiSuccess<null>> {
  return api.post("/classes", data);
}

export async function updateClass(
  id: string,
  data: Omit<ClassFormData, "_id">
): Promise<ApiSuccess<null>> {
  return api.patch(`/classes/${id}`, data);
}
