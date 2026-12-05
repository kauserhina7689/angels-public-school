import { api } from "@/lib/axios";
import { ApiSuccess } from "@/types/api";
import {
  FeeStructure,
  CreateFeeStructureInput,
  UpdateFeeStructureInput,
  CollectFeeInput,
  StudentConcessionInput,
  VoidPaymentInput,
  StudentFeeDetails,
  ListFeeDuesResponse,
  ListFeeTransactionsResponse,
  StudentFeePaymentRecord,
} from "./types.fees";

export const feesKeys = {
  all: ["fees"] as const,
  structures: () => [...feesKeys.all, "structures"] as const,
  dues: (params?: Record<string, unknown>) => [...feesKeys.all, "dues", params] as const,
  studentDetails: (id: string) => [...feesKeys.all, "student", id] as const,
  studentPortal: () => [...feesKeys.all, "student-portal"] as const,
  transactions: (params?: Record<string, unknown>) => [...feesKeys.all, "transactions", params] as const,
};

// Fee Structures
export async function listFeeStructures(): Promise<ApiSuccess<FeeStructure[]>> {
  return api.get("/fees/structures");
}

export async function createFeeStructure(
  input: CreateFeeStructureInput
): Promise<ApiSuccess<FeeStructure>> {
  return api.post("/fees/structures", input);
}

export async function updateFeeStructure(
  id: string,
  input: UpdateFeeStructureInput
): Promise<ApiSuccess<FeeStructure>> {
  return api.patch(`/fees/structures/${id}`, input);
}

export async function deleteFeeStructure(id: string): Promise<ApiSuccess<null>> {
  return api.delete(`/fees/structures/${id}`);
}

// Fee Collection
export async function collectFeePayment(
  input: CollectFeeInput
): Promise<ApiSuccess<StudentFeePaymentRecord>> {
  return api.post("/fees/collect", input);
}

// Fee Dues
export async function listFeeDues(params?: {
  classId?: string;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<ApiSuccess<ListFeeDuesResponse>> {
  return api.get("/fees/dues", { params });
}

// Student Fee Details (Admin/Accountant)
export async function getStudentFeeDetails(
  studentId: string
): Promise<ApiSuccess<StudentFeeDetails>> {
  return api.get(`/fees/student/${studentId}`);
}

// Student Portal Fee Details
export async function getStudentPortalFeeDetails(): Promise<ApiSuccess<StudentFeeDetails>> {
  return api.get("/student/fees");
}

// Transactions
export async function listFeeTransactions(params?: {
  classId?: string;
  studentId?: string;
  paymentMode?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
  page?: number;
  limit?: number;
}): Promise<ApiSuccess<ListFeeTransactionsResponse>> {
  return api.get("/fees/transactions", { params });
}

// Void Payment
export async function voidFeePayment(
  paymentId: string,
  input: VoidPaymentInput
): Promise<ApiSuccess<StudentFeePaymentRecord>> {
  return api.post(`/fees/transactions/${paymentId}/void`, input);
}

// Student Concession
export async function setStudentConcession(
  input: StudentConcessionInput
): Promise<ApiSuccess<unknown>> {
  return api.post("/fees/concessions", input);
}
