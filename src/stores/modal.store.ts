import { create } from "zustand";
import { HolidayType } from "@/types/school";
import { SessionSummary } from "@/stores/session.store";
import { ClassSummary } from "@/features/class/types.class";
import { StudentEditTarget } from "@/features/student/types.student";

export interface ModalPayloads {
  "holiday.upsert": { holiday?: HolidayType };
  "holiday.delete": { holiday: HolidayType };
  "session.upsert": { session?: SessionSummary; onCreated?: (created: SessionSummary) => void };
  "session.delete": { session: SessionSummary };
  "class.upsert": { class?: ClassSummary };
  "class.optional_subjects": { class: ClassSummary };
  "student.upsert": { student?: StudentEditTarget };
  "class.change.confirm": { pendingClassId: string; onConfirm: (classId: string) => void };
  "assignment.create": Record<string, never>;
  "assignment.delete": { _id: string };
  "user.upsert": { user?: import("@/features/users").User };
  "fee.structure.upsert": { structure?: import("@/features/fees").FeeStructure };
  "fee.receipt": {
    receiptNo: string;
    studentName: string;
    rollnumber?: string;
    className: string;
    amountPaid: number;
    paymentDate: string;
    paymentMode: string;
    transactionRef?: string;
    allocatedBreakdown: {
      head_id?: string;
      feeHeadName: string;
      amountAllocated: number;
      periodName?: string;
    }[];
    collectedByName: string;
    remarks?: string;
    status: string;
  };
  "fee.concession": {
    studentId: string;
    studentName: string;
    currentConcession?: {
      discountType: "percentage" | "fixed";
      discountValue: number;
      reason: string;
      exemptedHeadIds?: string[];
      customHeadAmounts?: { head_id: string; amount: number }[];
    } | null;
    feeHeads?: { head_id: string; name: string; amount: number }[];
  };
  "fee.void": { paymentId: string; receiptNo: string; amountPaid: number };
  "resultTemplate.upsert": { template?: import("@/features/result-templates").ResultTemplateDTO };
}

export type ModalKey = keyof ModalPayloads;

interface ModalEntry<K extends ModalKey = ModalKey> {
  key: K;
  props: ModalPayloads[K];
}

interface ModalState {
  stack: ModalEntry[];
  openModal: <K extends ModalKey>(key: K, props: ModalPayloads[K]) => void;
  closeModal: (key?: ModalKey) => void;
  closeAll: () => void;
}

export const useModalStore = create<ModalState>((set) => ({
  stack: [],
  openModal: (key, props) =>
    set((state) => ({
      stack: [...state.stack.filter((entry) => entry.key !== key), { key, props }],
    })),
  closeModal: (key) =>
    set((state) => ({
      stack: key
        ? state.stack.filter((entry) => entry.key !== key)
        : state.stack.slice(0, -1),
    })),
  closeAll: () => set({ stack: [] }),
}));

export function useModal() {
  const openModal = useModalStore((s) => s.openModal);
  const closeModal = useModalStore((s) => s.closeModal);
  const closeAll = useModalStore((s) => s.closeAll);
  return { openModal, closeModal, closeAll };
}

export function useIsModalOpen(key: ModalKey) {
  return useModalStore((s) => s.stack.some((entry) => entry.key === key));
}

export function useModalProps<K extends ModalKey>(key: K): ModalPayloads[K] | undefined {
  return useModalStore((s) => {
    const entry = s.stack.find((e) => e.key === key);
    return entry?.props as ModalPayloads[K] | undefined;
  });
}
