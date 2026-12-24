import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/types/api";
import { classKeys } from "@/features/class/keys.class";
import { studentKeys } from "@/features/student/keys.student";
import { rolloverKeys } from "./keys.rollover";
import {
  getActiveRolloverJob,
  startRolloverJob,
  updateRolloverJobStatus,
  cancelRolloverJob,
  getRolloverDrafts,
  saveRolloverDrafts,
  executeRolloverJob,
  copyClasses,
  getRolloverPreview,
  getTargetClassRoster,
  listStudentsForPromotion,
  promoteStudents,
} from "./api.rollover";
import { CopyClassesInput, PromoteStudentsInput } from "./types.rollover";

export function useRolloverPreview(sourceSessionId?: string, targetSessionId?: string) {
  return useQuery({
    queryKey: rolloverKeys.preview(sourceSessionId, targetSessionId),
    queryFn: async () => {
      if (!sourceSessionId || !targetSessionId) return null;
      const res = await getRolloverPreview(sourceSessionId, targetSessionId);
      return res.data;
    },
    enabled: !!sourceSessionId && !!targetSessionId && sourceSessionId !== targetSessionId,
  });
}

export function useTargetClassRoster(targetSessionId?: string, targetClassId?: string) {
  return useQuery({
    queryKey: rolloverKeys.targetRoster(targetSessionId, targetClassId),
    queryFn: async () => {
      if (!targetSessionId || !targetClassId) return null;
      const res = await getTargetClassRoster(targetSessionId, targetClassId);
      return res.data;
    },
    enabled: !!targetSessionId && !!targetClassId,
  });
}

export function useStudentsForPromotion(
  sourceSessionId?: string,
  sourceClassId?: string,
  targetSessionId?: string
) {
  return useQuery({
    queryKey: rolloverKeys.students(sourceSessionId, sourceClassId, targetSessionId),
    queryFn: async () => {
      if (!sourceSessionId || !sourceClassId) return [];
      const res = await listStudentsForPromotion(sourceSessionId, sourceClassId, targetSessionId);
      return res.data;
    },
    enabled: !!sourceSessionId && !!sourceClassId,
  });
}

export function useCopyClasses() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (data: CopyClassesInput) => {
      const res = await copyClasses(data);
      return res.data;
    },
    onSuccess: (data, variables) => {
      toast.success(
        `Successfully copied ${data.createdCount} classes (${data.skippedCount} already existed)`
      );
      qc.invalidateQueries({ queryKey: rolloverKeys.all });
      qc.invalidateQueries({ queryKey: classKeys.all(variables.targetSessionId) });
    },
    onError: (err: ApiError) => {
      toast.error(err.message || "Failed to copy classes");
    },
  });
}

export function usePromoteStudents() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (data: PromoteStudentsInput) => {
      const res = await promoteStudents(data);
      return res.data;
    },
    onSuccess: (data, variables) => {
      toast.success(
        `Promotion complete: ${data.promotedCount} promoted, ${data.repeatedCount} repeated, ${data.jumpedCount} jumped, ${data.passedOutCount} passed out, ${data.leftSchoolCount} left school`
      );
      qc.invalidateQueries({ queryKey: rolloverKeys.all });
      qc.invalidateQueries({ queryKey: studentKeys.all(variables.sourceSessionId) });
      qc.invalidateQueries({ queryKey: studentKeys.all(variables.targetSessionId) });
      qc.invalidateQueries({ queryKey: classKeys.all(variables.sourceSessionId) });
      qc.invalidateQueries({ queryKey: classKeys.all(variables.targetSessionId) });
    },
    onError: (err: ApiError) => {
      toast.error(err.message || "Failed to execute student promotions");
    },
  });
}

export function useActiveRolloverJob() {
  return useQuery({
    queryKey: ["rollover-active-job"],
    queryFn: () => getActiveRolloverJob().then((res) => res.data?.job),
  });
}

export function useStartRolloverJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: startRolloverJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rollover-active-job"] });
    },
    onError: (err: ApiError) => {
      toast.error(err.message || "Failed to start rollover job");
    },
  });
}

export function useUpdateRolloverJobStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateRolloverJobStatus,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rollover-active-job"] });
    },
    onError: (err: ApiError) => {
      toast.error(err.message || "Failed to update rollover job");
    },
  });
}

export function useCancelRolloverJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelRolloverJob,
    onSuccess: () => {
      toast.info("Rollover job cancelled");
      queryClient.invalidateQueries({ queryKey: ["rollover-active-job"] });
      queryClient.invalidateQueries({ queryKey: ["rollover-drafts-all"] });
      queryClient.invalidateQueries({ queryKey: ["rollover-drafts"] });
    },
    onError: (err: ApiError) => {
      toast.error(err.message || "Failed to cancel rollover job");
    },
  });
}

export function useRolloverDrafts(jobId: string, sourceClassId: string) {
  return useQuery({
    queryKey: ["rollover-drafts", jobId, sourceClassId],
    queryFn: () => getRolloverDrafts(jobId, sourceClassId).then((res) => res.data?.drafts),
    enabled: !!jobId && !!sourceClassId,
  });
}

export function useAllRolloverDrafts(jobId: string) {
  return useQuery({
    queryKey: ["rollover-drafts-all", jobId],
    queryFn: () => getRolloverDrafts(jobId, "all").then((res) => res.data?.drafts || []),
    enabled: !!jobId,
  });
}

export function useSaveRolloverDrafts() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveRolloverDrafts,
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ["rollover-drafts", variables.jobId, variables.sourceClassId],
      });
      queryClient.invalidateQueries({
        queryKey: ["rollover-drafts-all", variables.jobId],
      });
    },
    onError: (err: ApiError) => {
      toast.error(err.message || "Failed to save rollover drafts");
    },
  });
}

export function useExecuteRolloverJob() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: executeRolloverJob,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["rollover-active-job"] });
      queryClient.invalidateQueries({ queryKey: rolloverKeys.all });
      queryClient.invalidateQueries({ queryKey: ["rollover-drafts-all"] });
      queryClient.invalidateQueries({ queryKey: ["classes"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
    },
    onError: (err: ApiError) => {
      toast.error(err.message || "Failed to execute rollover job");
    },
  });
}
