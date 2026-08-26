import { create } from "zustand";

export interface SessionSummary {
  _id: string;
  name: string;
  startDate: string;
  endDate: string;
}

interface SessionState {
  sessionId: string;
  sessions: SessionSummary[];
  hydrate: (sessions: SessionSummary[], currentSessionId?: string) => void;
  setSessionId: (id: string) => void;
}

export const useSessionStore = create<SessionState>((set) => ({
  sessionId: "",
  sessions: [],
  hydrate: (sessions, currentSessionId) =>
    set((state) => ({
      sessions,
      sessionId: state.sessionId || currentSessionId || sessions.at(-1)?._id || "",
    })),
  setSessionId: (id) => set({ sessionId: id }),
}));
