export const resultTemplateKeys = {
  all: ["result-templates"] as const,
  list: (sessionId: string | null) => [...resultTemplateKeys.all, "list", sessionId] as const,
};
