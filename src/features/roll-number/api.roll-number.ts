import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import {
  ClassRollStatusResult,
  AlignRollNumbersInput,
  AlignRollNumbersResult,
} from "./types.roll-number";

export async function getClassRollStatus(
  classId: string
): Promise<ApiSuccess<ClassRollStatusResult>> {
  return api.get(`/classes/${classId}/roll-numbers`);
}

export async function alignRollNumbers(
  data: AlignRollNumbersInput
): Promise<ApiSuccess<AlignRollNumbersResult>> {
  return api.post(`/classes/${data.classId}/roll-numbers`, data);
}
