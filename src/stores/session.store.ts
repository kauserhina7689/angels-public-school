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
    set((state) => {
      const nextSessionId =
        state.sessionId || currentSessionId || sessions.at(-1)?._id || "";
      if (
        state.sessionId === nextSessionId &&
        state.sessions.length === sessions.length &&
        state.sessions.every((s, i) => s._id === sessions[i]?._id)
      ) {
        return state;
      }
      return { sessions, sessionId: nextSessionId };
    }),
  setSessionId: (id) => set({ sessionId: id }),
}));
