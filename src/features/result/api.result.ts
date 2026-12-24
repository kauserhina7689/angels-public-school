import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import { TabulationResponse } from "./types.result";

export async function getTabulation(classId: string): Promise<ApiSuccess<TabulationResponse>> {
  return api.get("/results/tabulation", { params: { classId } });
}
