export const rollNumberKeys = {
  all: ["roll-numbers"] as const,
  classStatus: (classId?: string) =>
    [...rollNumberKeys.all, "class", classId] as const,
};
