import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/types/api";
import { useSessionStore } from "@/stores/session.store";
import { resultKeys } from "@/features/result";
import { marksKeys } from "./keys.marks";
import { listMarks, saveMark, saveAllMarks } from "./api.marks";

export function useMarks(classId: string, subjectId: string, examType: string) {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: marksKeys.list(sessionId, classId, subjectId, examType),
    queryFn: async () => (await listMarks(classId, subjectId, examType)).data,
    enabled: !!sessionId && !!classId && !!subjectId && !!examType,
  });
}

export function useSaveMark() {
  const qc = useQueryClient();
  const sessionId = useSessionStore((s) => s.sessionId);

  return useMutation({
    mutationFn: saveMark,
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: marksKeys.all(sessionId) });
      qc.invalidateQueries({ queryKey: resultKeys.all(sessionId) });
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}

export function useSaveAllMarks() {
  const qc = useQueryClient();
  const sessionId = useSessionStore((s) => s.sessionId);

  return useMutation({
    mutationFn: saveAllMarks,
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: marksKeys.all(sessionId) });
      qc.invalidateQueries({ queryKey: resultKeys.all(sessionId) });
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}
