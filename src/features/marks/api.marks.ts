import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import { MarkRow } from "./types.marks";
import { SaveMarkData, SaveAllMarksData } from "./schema.marks";

export async function listMarks(
  classname: string,
  subject: string,
  exam: string
): Promise<ApiSuccess<MarkRow[]>> {
  return api.get("/marks", { params: { classname, subject, exam } });
}

export async function saveMark(data: SaveMarkData): Promise<ApiSuccess<null>> {
  return api.post("/marks", data);
}

export async function saveAllMarks(data: SaveAllMarksData): Promise<ApiSuccess<null>> {
  return api.post("/marks/bulk", data);
}
