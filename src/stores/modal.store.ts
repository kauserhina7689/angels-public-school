import { create } from "zustand";
import { HolidayType } from "@/types/school";
import { SessionSummary } from "@/stores/session.store";
import { ClassSummary } from "@/features/class/types.class";
import { StudentEditTarget } from "@/features/student/types.student";

export interface ModalPayloads {
  "holiday.upsert": { holiday?: HolidayType };
  "holiday.delete": { holiday: HolidayType };
  "session.upsert": { session?: SessionSummary };
  "class.upsert": { class?: ClassSummary };
  "student.upsert": { student?: StudentEditTarget };
  "class.change.confirm": { pendingClassId: string; onConfirm: (classId: string) => void };
  "assignment.create": Record<string, never>;
  "assignment.delete": { _id: string };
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
