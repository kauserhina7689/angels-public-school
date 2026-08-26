import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/types/api";
import { useSessionStore } from "@/stores/session.store";
import { attendanceKeys } from "./keys.attendance";
import { getDailyAttendance, getMonthlyAttendance, markAttendance } from "./api.attendance";

export function useDailyAttendance(date?: string) {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: attendanceKeys.day(sessionId, date),
    queryFn: async () => (await getDailyAttendance(date)).data,
    enabled: !!sessionId,
  });
}

export function useMonthlyAttendance(date?: string) {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: attendanceKeys.month(sessionId, date),
    queryFn: async () => (await getMonthlyAttendance(date)).data,
    enabled: !!sessionId,
  });
}

export function useMarkAttendance() {
  const qc = useQueryClient();
  const sessionId = useSessionStore((s) => s.sessionId);

  return useMutation({
    mutationFn: markAttendance,
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: attendanceKeys.all(sessionId) });
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}
