import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/types/api";
import { useSessionStore } from "@/stores/session.store";
import { useModal } from "@/stores/modal.store";
import { sessionKeys } from "./keys.session";
import { listSessions, createSession, updateSession, setCurrentSession } from "./api.session";
import { SessionFormValues } from "./schema.session";

export function useSessions() {
  return useQuery({
    queryKey: sessionKeys.list(),
    queryFn: async () => (await listSessions()).data,
  });
}

export function useSaveSession() {
  const qc = useQueryClient();
  const { closeModal } = useModal();

  return useMutation({
    mutationFn: async (data: SessionFormValues) => {
      const { _id, ...rest } = data;
      return _id && _id !== "new" ? updateSession(_id, rest) : createSession(rest);
    },
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: sessionKeys.all });
      closeModal("session.upsert");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}

export function useSetCurrentSession() {
  const qc = useQueryClient();
  const setSessionId = useSessionStore((s) => s.setSessionId);

  return useMutation({
    mutationFn: setCurrentSession,
    onSuccess: (res) => {
      setSessionId(res.data.sessionId);
      toast.success(res.message);
      qc.invalidateQueries();
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}
