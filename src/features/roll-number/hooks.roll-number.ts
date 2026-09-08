import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/types/api";
import { studentKeys } from "@/features/student/keys.student";
import { marksKeys } from "@/features/marks/keys.marks";
import { classKeys } from "@/features/class/keys.class";
import { useSessionStore } from "@/stores/session.store";
import { rollNumberKeys } from "./keys.roll-number";
import { getClassRollStatus, alignRollNumbers } from "./api.roll-number";
import { AlignRollNumbersInput } from "./types.roll-number";

export function useClassRollStatus(classId?: string) {
  return useQuery({
    queryKey: rollNumberKeys.classStatus(classId),
    queryFn: async () => {
      if (!classId) return null;
      const res = await getClassRollStatus(classId);
      return res.data;
    },
    enabled: !!classId,
  });
}

export function useAlignRollNumbers() {
  const qc = useQueryClient();
  const sessionId = useSessionStore((s) => s.sessionId);

  return useMutation({
    mutationFn: async (data: AlignRollNumbersInput) => {
      const res = await alignRollNumbers(data);
      return res.data;
    },
    onSuccess: (data) => {
      toast.success(
        `Roll numbers successfully re-aligned for ${data.className} (${data.updatedCount} students updated)`
      );
      qc.invalidateQueries({ queryKey: rollNumberKeys.classStatus(data.classId) });
      qc.invalidateQueries({ queryKey: studentKeys.all(sessionId) });
      qc.invalidateQueries({ queryKey: classKeys.all(sessionId) });
      qc.invalidateQueries({ queryKey: marksKeys.all(sessionId) });
    },
    onError: (err: ApiError) => {
      toast.error(err.message || "Failed to align roll numbers");
    },
  });
}
