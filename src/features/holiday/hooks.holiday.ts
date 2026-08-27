import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/types/api";
import { useSessionStore } from "@/stores/session.store";
import { useModal } from "@/stores/modal.store";
import { holidayKeys } from "./keys.holiday";
import { listHolidays, createHoliday, updateHoliday, deleteHoliday, markSundays } from "./api.holiday";
import { HolidayFormData } from "./schema.holiday";

export function useHolidays() {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: holidayKeys.list(sessionId),
    queryFn: async () => (await listHolidays()).data,
    enabled: !!sessionId,
  });
}

export function useSaveHoliday() {
  const qc = useQueryClient();
  const sessionId = useSessionStore((s) => s.sessionId);
  const { closeModal } = useModal();

  return useMutation({
    mutationFn: async (data: HolidayFormData) => {
      const { _id, ...rest } = data;
      return _id && _id !== "new" ? updateHoliday(_id, rest) : createHoliday(rest);
    },
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: holidayKeys.all(sessionId) });
      closeModal("holiday.upsert");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}

export function useDeleteHoliday() {
  const qc = useQueryClient();
  const sessionId = useSessionStore((s) => s.sessionId);
  const { closeModal } = useModal();

  return useMutation({
    mutationFn: deleteHoliday,
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: holidayKeys.all(sessionId) });
      closeModal("holiday.delete");
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}

export function useMarkSundays() {
  const qc = useQueryClient();
  const sessionId = useSessionStore((s) => s.sessionId);

  return useMutation({
    mutationFn: markSundays,
    onSuccess: (res) => {
      toast.success(res.message);
      qc.invalidateQueries({ queryKey: holidayKeys.all(sessionId) });
    },
    onError: (error: ApiError) => {
      toast.error(error.message);
    },
  });
}
