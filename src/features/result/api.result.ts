import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import { StudentResultRow } from "./types.result";

export async function getTabulation(classId: string): Promise<ApiSuccess<StudentResultRow[]>> {
  return api.get("/results/tabulation", { params: { classId } });
}
