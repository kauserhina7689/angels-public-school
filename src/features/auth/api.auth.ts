import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import { AuthResult } from "./types.auth";

interface LoginPayload {
  mobileNumber: number;
  password: string;
}

export async function loginSchool(data: LoginPayload): Promise<ApiSuccess<AuthResult>> {
  return api.post("/auth/login", data);
}

export async function loginStudent(data: LoginPayload): Promise<ApiSuccess<AuthResult>> {
  return api.post("/auth/student-login", data);
}

export async function logout(): Promise<ApiSuccess<null>> {
  return api.post("/auth/logout");
}
