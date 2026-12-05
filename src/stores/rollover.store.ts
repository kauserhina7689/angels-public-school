import { create } from "zustand";
import { persist } from "zustand/middleware";
import { StudentPromotionDraftState } from "@/features/rollover/types.rollover";

const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

export interface DraftEntry {
  updatedAt: number;
  students: StudentPromotionDraftState[];
}

export interface RolloverStoreState {
  drafts: Record<string, DraftEntry | StudentPromotionDraftState[]>;
  saveDraft: (key: string, draft: StudentPromotionDraftState[]) => void;
  getDraft: (key: string) => StudentPromotionDraftState[] | null;
  clearDraft: (key: string) => void;
  clearAllDrafts: () => void;
  cleanupExpiredDrafts: () => void;
}

export const useRolloverStore = create<RolloverStoreState>()(
  persist(
    (set, get) => ({
      drafts: {},
      saveDraft: (key, draft) =>
        set((state) => ({
          drafts: {
            ...state.drafts,
            [key]: {
              updatedAt: Date.now(),
              students: draft,
            },
          },
        })),
      getDraft: (key) => {
        const entry = get().drafts[key];
        if (!entry) return null;
        if (Array.isArray(entry)) return entry;
        // Check TTL
        if (Date.now() - entry.updatedAt > DRAFT_TTL_MS) {
          get().clearDraft(key);
          return null;
        }
        return entry.students;
      },
      clearDraft: (key) =>
        set((state) => {
          const newDrafts = { ...state.drafts };
          delete newDrafts[key];
          return { drafts: newDrafts };
        }),
      clearAllDrafts: () => set({ drafts: {} }),
      cleanupExpiredDrafts: () =>
        set((state) => {
          const now = Date.now();
          const cleanDrafts: Record<string, DraftEntry | StudentPromotionDraftState[]> = {};
          for (const [k, v] of Object.entries(state.drafts)) {
            if (Array.isArray(v)) {
              cleanDrafts[k] = v;
            } else if (now - v.updatedAt <= DRAFT_TTL_MS) {
              cleanDrafts[k] = v;
            }
          }
          return { drafts: cleanDrafts };
        }),
    }),
    {
      name: "rollover-drafts-storage",
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.cleanupExpiredDrafts();
        }
      },
    }
  )
);
