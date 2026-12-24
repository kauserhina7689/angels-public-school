import type { ResultTemplateDTO } from "@/config/exams.config";
import type { studentResultType } from "@/types/school";

export type StudentResultRow = studentResultType;

export interface TabulationResponse {
  template: ResultTemplateDTO;
  sessionName: string;
  students: StudentResultRow[];
}
