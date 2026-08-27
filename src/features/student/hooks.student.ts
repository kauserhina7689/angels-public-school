import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/types/api";
import { useSessionStore } from "@/stores/session.store";
import { useModal } from "@/stores/modal.store";
import { classKeys } from "@/features/class";
import { resultKeys } from "@/features/result";
import { studentKeys } from "./keys.student";
import { getStudent, listStudents, createStudent, updateStudent, deleteStudent } from "./api.student";
import { StudentFormData } from "./schema.student";

export function useStudents() {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: studentKeys.list(sessionId),
    queryFn: async () => (await listStudents()).data,
    enabled: !!sessionId,
  });
}

export function useStudent(id: string) {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: studentKeys.detail(sessionId, id),
    queryFn: async () => (await getStudent(id)).data,
    enabled: !!sessionId && !!id,
  });
}

export function useSaveStudent() {
  const qc = useQueryClient();
  const sessionId = useSessionStore((s) => s.sessionId);
  const { closeModal } = useModal();

  return useMutation({
    mutationFn: async (data: StudentFormData & { oldClassId: string }) => {
      const { _id, oldClassId, ...rest } = data;
      return _id && _id !== "new" ? updateStudent(_id, rest, oldClassId) : createStudent(rest);
    },
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: classKeys.all(sessionId) });
      qc.invalidateQueries({ queryKey: studentKeys.all(sessionId) });
      qc.invalidateQueries({ queryKey: resultKeys.all(sessionId) });
      closeModal("student.upsert");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}

export function useDeleteStudent() {
  const qc = useQueryClient();
  const sessionId = useSessionStore((s) => s.sessionId);

  return useMutation({
    mutationFn: deleteStudent,
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: classKeys.all(sessionId) });
      qc.invalidateQueries({ queryKey: studentKeys.all(sessionId) });
      qc.invalidateQueries({ queryKey: resultKeys.all(sessionId) });
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}
