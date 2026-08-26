"use client";
import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSessionStore } from "@/stores/session.store";
import { useSetCurrentSession } from "@/features/session";

function SessionSelector() {
  const sessions = useSessionStore((s) => s.sessions);
  const currentSessionId = useSessionStore((s) => s.sessionId);
  const setCurrentSession = useSetCurrentSession();

  function handleChange(id: string) {
    if (id === currentSessionId) return;
    setCurrentSession.mutate(id);
  }

  return (
    <Select
      onValueChange={handleChange}
      value={
        sessions.find((s) => s._id === currentSessionId)?._id ||
        sessions.at(-1)?._id
      }
    >
      <SelectTrigger className="w-full outline-none border-border-subtle bg-surface">
        <SelectValue placeholder="Session" />
      </SelectTrigger>
      <SelectContent>
        {sessions.map((session) => (
          <SelectItem key={session._id} value={session._id}>
            {session.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default SessionSelector;
