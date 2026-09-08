export const rolloverKeys = {
  all: ["rollover"] as const,
  preview: (sourceId?: string, targetId?: string) =>
    [...rolloverKeys.all, "preview", sourceId, targetId] as const,
  students: (sourceSessionId?: string, sourceClassId?: string, targetSessionId?: string) =>
    [...rolloverKeys.all, "students", sourceSessionId, sourceClassId, targetSessionId] as const,
};
