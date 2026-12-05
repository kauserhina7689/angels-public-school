import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import {
  StudentProfile,
  ListStudentsResponse,
  ListStudentsParams,
  StudentSearchResult,
} from "./types.student";
import { StudentFormData } from "./schema.student";

function toFormData(data: Omit<StudentFormData, "_id">, extra?: Record<string, string>) {
  const { file, ...rest } = data;
  const form = new FormData();
  form.set("data", JSON.stringify({ ...rest, ...extra }));
  if (file instanceof File) {
    form.set("file", file);
  }
  return form;
}

export async function listStudents(
  params?: ListStudentsParams
): Promise<ApiSuccess<ListStudentsResponse>> {
  return api.get("/students", { params });
}

export async function searchStudents(
  query: string,
  classId?: string,
  limit: number = 15
): Promise<ApiSuccess<StudentSearchResult[]>> {
  return api.get("/students/search", {
    params: { q: query, classId, limit },
  });
}

export async function getStudent(id: string): Promise<ApiSuccess<StudentProfile>> {
  return api.get(`/students/${id}`);
}

export async function createStudent(data: Omit<StudentFormData, "_id">): Promise<ApiSuccess<null>> {
  return api.post("/students", toFormData(data), {
    headers: { "Content-Type": "multipart/form-data" },
  });
}

export async function updateStudent(
  id: string,
  data: Omit<StudentFormData, "_id">,
  oldClassId: string
): Promise<ApiSuccess<null>> {
  return api.patch(`/students/${id}`, toFormData(data, { oldClassId }), {
    headers: { "Content-Type": "multipart/form-data" },
  });
}

export async function deleteStudent(id: string): Promise<ApiSuccess<null>> {
  return api.delete(`/students/${id}`);
}

export async function unenrollStudent(id: string): Promise<ApiSuccess<null>> {
  return api.delete(`/students/${id}/unenroll`);
}

export interface UpdateStudentStatusParams {
  id: string;
  status: "active" | "passed_out" | "left_school";
  reason?: string;
  date?: string;
}

export async function updateStudentStatus({ id, ...data }: UpdateStudentStatusParams): Promise<ApiSuccess<null>> {
  return api.patch(`/students/${id}/status`, data);
}
