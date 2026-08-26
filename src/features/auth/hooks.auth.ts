import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ApiError } from "@/types/api";
import { loginSchool, loginStudent, logout } from "./api.auth";
import { LoginFormValues } from "./schema.auth";

export function useLogin() {
  const router = useRouter();

  return useMutation({
    mutationFn: async (data: LoginFormValues) => {
      const payload = { mobileNumber: data.mobileNumber, password: data.password };
      return data.userType === "school" ? loginSchool(payload) : loginStudent(payload);
    },
    onSuccess: (res, variables) => {
      toast.success(res.message);
      router.push(variables.userType === "school" ? "/school" : "/student");
      router.refresh();
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}

export function useLogout() {
  const router = useRouter();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: logout,
    onSuccess: (res) => {
      toast.success(res.message);
      qc.clear();
      router.push("/login");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}
