import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ApiError } from "@/types/api";
import { useSessionStore } from "@/stores/session.store";
import {
  listFeeStructures,
  createFeeStructure,
  updateFeeStructure,
  deleteFeeStructure,
  collectFeePayment,
  listFeeDues,
  getStudentFeeDetails,
  getStudentPortalFeeDetails,
  listFeeTransactions,
  voidFeePayment,
  setStudentConcession,
  feesKeys,
} from "./api.fees";
import {
  CreateFeeStructureInput,
  UpdateFeeStructureInput,
  CollectFeeInput,
  StudentConcessionInput,
  VoidPaymentInput,
  FeeStructure,
  ListFeeDuesResponse,
  ListFeeTransactionsResponse,
  StudentFeeDetails,
} from "./types.fees";

// Fee Structures Hook
export function useFeeStructures() {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery<FeeStructure[]>({
    queryKey: [...feesKeys.structures(), sessionId],
    queryFn: async () => (await listFeeStructures()).data,
  });
}

export function useCreateFeeStructure() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateFeeStructureInput) => createFeeStructure(input),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: feesKeys.all });
      toast.success(res.message || "Fee structure created successfully");
    },
    onError: (error: ApiError) => {
      toast.error(error?.message || "Failed to create fee structure");
    },
  });
}

export function useUpdateFeeStructure() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateFeeStructureInput }) =>
      updateFeeStructure(id, input),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: feesKeys.all });
      toast.success(res.message || "Fee structure updated successfully");
    },
    onError: (error: ApiError) => {
      toast.error(error?.message || "Failed to update fee structure");
    },
  });
}

export function useDeleteFeeStructure() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteFeeStructure(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: feesKeys.all });
      toast.success(res.message || "Fee structure deleted successfully");
    },
    onError: (error: ApiError) => {
      toast.error(error?.message || "Failed to delete fee structure");
    },
  });
}

// Fee Dues Register Hook
export function useFeeDues(params?: {
  classId?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery<ListFeeDuesResponse>({
    queryKey: [...feesKeys.dues(params), sessionId],
    queryFn: async () => (await listFeeDues(params)).data,
  });
}

// Student Fee Details Hook
export function useStudentFeeDetails(studentId: string | undefined | null) {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery<StudentFeeDetails>({
    queryKey: [...feesKeys.studentDetails(studentId || ""), sessionId],
    queryFn: async () => {
      if (!studentId) throw new Error("Student ID is required");
      return (await getStudentFeeDetails(studentId)).data;
    },
    enabled: !!studentId && !!sessionId,
  });
}

// Student Portal Fee Details Hook
export function useStudentPortalFeeDetails() {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery<StudentFeeDetails>({
    queryKey: [...feesKeys.studentPortal(), sessionId],
    queryFn: async () => (await getStudentPortalFeeDetails()).data,
  });
}

// Fee Collection Hook
export function useCollectFee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CollectFeeInput) => collectFeePayment(input),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: feesKeys.all });
      toast.success(res.message || "Fee payment recorded successfully");
    },
    onError: (error: ApiError) => {
      toast.error(error?.message || "Failed to collect fee");
    },
  });
}

// Fee Transactions Hook
export function useFeeTransactions(params?: {
  classId?: string;
  studentId?: string;
  paymentMode?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}) {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery<ListFeeTransactionsResponse>({
    queryKey: [...feesKeys.transactions(params), sessionId],
    queryFn: async () => (await listFeeTransactions(params)).data,
  });
}

// Void Payment Hook
export function useVoidFeePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ paymentId, input }: { paymentId: string; input: VoidPaymentInput }) =>
      voidFeePayment(paymentId, input),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: feesKeys.all });
      toast.success(res.message || "Payment voided successfully");
    },
    onError: (error: ApiError) => {
      toast.error(error?.message || "Failed to void payment");
    },
  });
}

// Concession Hook
export function useSetStudentConcession() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: StudentConcessionInput) => setStudentConcession(input),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: feesKeys.all });
      toast.success(res.message || "Concession applied successfully");
    },
    onError: (error: ApiError) => {
      toast.error(error?.message || "Failed to apply concession");
    },
  });
}
