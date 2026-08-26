import { useQuery } from "@tanstack/react-query";
import { useSessionStore } from "@/stores/session.store";
import { resultKeys } from "./keys.result";
import { getTabulation } from "./api.result";

export function useTabulation(classId: string) {
  const sessionId = useSessionStore((s) => s.sessionId);
  return useQuery({
    queryKey: resultKeys.tabulation(sessionId, classId),
    queryFn: async () => (await getTabulation(classId)).data,
    enabled: !!sessionId && !!classId,
  });
}
