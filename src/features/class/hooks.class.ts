import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/types/api";
import { useSessionStore } from "@/stores/session.store";
import { useModal } from "@/stores/modal.store";
import { studentKeys } from "@/features/student";
import { marksKeys } from "@/features/marks";
import { resultKeys } from "@/features/result";
import { classKeys } from "./keys.class";
import { listClasses, listPopulatedClasses, createClass, updateClass } from "./api.class";
import { ClassFormData } from "./schema.class";

export function useClasses() {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: classKeys.list(sessionId),
    queryFn: async () => (await listClasses()).data,
    enabled: !!sessionId,
  });
}

export function usePopulatedClasses() {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: classKeys.populated(sessionId),
    queryFn: async () => (await listPopulatedClasses()).data,
    enabled: !!sessionId,
  });
}

export function useSaveClass() {
  const qc = useQueryClient();
  const sessionId = useSessionStore((s) => s.sessionId);
  const { closeModal } = useModal();

  return useMutation({
    mutationFn: async (data: ClassFormData) => {
      const { _id, ...rest } = data;
      return _id && _id !== "new" ? updateClass(_id, rest) : createClass(rest);
    },
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: classKeys.all(sessionId) });
      qc.invalidateQueries({ queryKey: studentKeys.all(sessionId) });
      qc.invalidateQueries({ queryKey: marksKeys.all(sessionId) });
      qc.invalidateQueries({ queryKey: resultKeys.all(sessionId) });
      closeModal("class.upsert");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}
