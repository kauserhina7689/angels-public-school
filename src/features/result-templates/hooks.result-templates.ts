import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSessionStore } from "@/stores/session.store";
import { useModalStore } from "@/stores/modal.store";
import { resultTemplateKeys } from "./keys.result-templates";
import {
  assignTemplateClasses,
  createResultTemplate,
  deleteResultTemplate,
  listResultTemplates,
  updateResultTemplate,
} from "./api.result-templates";
import { CreateResultTemplatePayload, UpdateResultTemplatePayload } from "./types.result-templates";

export function useResultTemplates() {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: resultTemplateKeys.list(sessionId),
    queryFn: async () => (await listResultTemplates()).data,
    enabled: Boolean(sessionId),
  });
}

export function useCreateResultTemplate() {
  const queryClient = useQueryClient();
  const closeModal = useModalStore((s) => s.closeModal);

  return useMutation({
    mutationFn: (payload: CreateResultTemplatePayload) => createResultTemplate(payload),
    onSuccess: (res) => {
      toast.success(res.message || "Result template created");
      queryClient.invalidateQueries({ queryKey: resultTemplateKeys.all });
      queryClient.invalidateQueries({ queryKey: ["results"] });
      closeModal("resultTemplate.upsert");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to create result template");
    },
  });
}

export function useUpdateResultTemplate() {
  const queryClient = useQueryClient();
  const closeModal = useModalStore((s) => s.closeModal);

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: UpdateResultTemplatePayload }) =>
      updateResultTemplate(id, payload),
    onSuccess: (res) => {
      toast.success(res.message || "Result template updated");
      queryClient.invalidateQueries({ queryKey: resultTemplateKeys.all });
      queryClient.invalidateQueries({ queryKey: ["results"] });
      closeModal("resultTemplate.upsert");
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to update result template");
    },
  });
}

export function useDeleteResultTemplate() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteResultTemplate(id),
    onSuccess: (res) => {
      toast.success(res.message || "Result template deleted");
      queryClient.invalidateQueries({ queryKey: resultTemplateKeys.all });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to delete result template");
    },
  });
}

export function useAssignTemplateClasses() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, classIds }: { id: string; classIds: string[] }) =>
      assignTemplateClasses(id, classIds),
    onSuccess: (res) => {
      toast.success(res.message || "Classes assigned");
      queryClient.invalidateQueries({ queryKey: resultTemplateKeys.all });
      queryClient.invalidateQueries({ queryKey: ["classes"] });
      queryClient.invalidateQueries({ queryKey: ["results"] });
    },
    onError: (err: Error) => {
      toast.error(err.message || "Failed to assign classes");
    },
  });
}
