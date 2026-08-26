import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/types/api";
import { useSessionStore } from "@/stores/session.store";
import { useModal } from "@/stores/modal.store";
import { assignmentKeys } from "./keys.assignment";
import { listAssignments, createAssignment, deleteAssignment } from "./api.assignment";

export function useAssignments() {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: assignmentKeys.list(sessionId),
    queryFn: async () => (await listAssignments()).data,
    enabled: !!sessionId,
  });
}

export function useCreateAssignment() {
  const qc = useQueryClient();
  const sessionId = useSessionStore((s) => s.sessionId);
  const { closeModal } = useModal();

  return useMutation({
    mutationFn: createAssignment,
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: assignmentKeys.all(sessionId) });
      closeModal("assignment.create");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}

export function useDeleteAssignment() {
  const qc = useQueryClient();
  const sessionId = useSessionStore((s) => s.sessionId);
  const { closeModal } = useModal();

  return useMutation({
    mutationFn: deleteAssignment,
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: assignmentKeys.all(sessionId) });
      closeModal("assignment.delete");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}
