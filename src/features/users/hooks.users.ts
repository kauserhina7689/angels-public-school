import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { listUsers, createUser, updateUser, usersKeys } from "./api.users";
import { CreateUserInput, UpdateUserInput, User } from "./types.users";
import { toast } from "sonner";
import { ApiError } from "@/types/api";

export function useUsers() {
  return useQuery<User[]>({
    queryKey: usersKeys.all,
    queryFn: async () => (await listUsers()).data,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateUserInput) => createUser(input),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: usersKeys.all });
      toast.success(res.message || "User created successfully");
    },
    onError: (error: ApiError) => {
      toast.error(error?.message || "Failed to create user");
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateUserInput }) => updateUser(id, input),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: usersKeys.all });
      toast.success(res.message || "User updated successfully");
    },
    onError: (error: ApiError) => {
      toast.error(error?.message || "Failed to update user");
    },
  });
}
