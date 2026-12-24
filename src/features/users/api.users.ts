import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import { User, CreateUserInput, UpdateUserInput } from "./types.users";

export const usersKeys = {
  all: ["users"] as const,
};

export async function listUsers(): Promise<ApiSuccess<User[]>> {
  return api.get("/users");
}

export async function createUser(input: CreateUserInput): Promise<ApiSuccess<User>> {
  return api.post("/users", input);
}

export async function updateUser(id: string, input: UpdateUserInput): Promise<ApiSuccess<User>> {
  return api.patch(`/users/${id}`, input);
}
