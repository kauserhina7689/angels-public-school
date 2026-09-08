import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/types/api";
import { classKeys } from "@/features/class/keys.class";
import { studentKeys } from "@/features/student/keys.student";
import { rolloverKeys } from "./keys.rollover";
import {
  copyClasses,
  getRolloverPreview,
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
